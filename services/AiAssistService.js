const pool = require('../db/queries');
const { generateConversationalReply } = require('./OpenAi');
const { getConfig, buildSystemPrompt, getDocumentsText } = require('./AiAgentService');
const { getOpenAiKey, logAiUsage } = require('./IntegrationService');

// Copiloto de IA do ATENDENTE — diferente do agente em piloto automático
// (AiAgentService), que responde o cliente sozinho. Aqui a IA trabalha para o
// humano: sugere rascunho de resposta, resume a conversa e cria variações de
// mensagem para disparo. Tudo usa a chave OpenAI DA EMPRESA (getOpenAiKey),
// com medição de custo em ai_usage_log.

const exigirChave = async (schema) => {
  const keyInfo = await getOpenAiKey(schema);
  if (!keyInfo) {
    const err = new Error('Nenhuma chave OpenAI configurada para esta empresa');
    err.codigo = 'sem_chave';
    throw err;
  }
  return keyInfo;
};

// Histórico recente do chat no formato de conversa. Mídia vira marcador textual:
// o modelo precisa saber que algo foi trocado ali, não do base64.
const carregarConversa = async (schema, chatId, limite = 24) => {
  const chat = await pool.query(`SELECT * FROM ${schema}.chats WHERE id = $1`, [chatId]);
  if (!chat.rows[0]) {
    const err = new Error('Conversa não encontrada');
    err.codigo = 'chat_inexistente';
    throw err;
  }
  const msgs = await pool.query(
    `SELECT body, from_me, message_type FROM ${schema}.messages
      WHERE chat_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [chatId, limite]
  );
  const historico = msgs.rows.reverse().map((m) => ({
    role: m.from_me ? 'assistant' : 'user',
    content: m.body && String(m.body).trim()
      ? String(m.body).slice(0, 1500)
      : `[${m.message_type || 'mídia'}]`,
  }));
  return { chat: chat.rows[0], historico };
};

// Rascunho de resposta para o atendente revisar (nunca envia sozinho).
const sugerirResposta = async (schema, chatId) => {
  const keyInfo = await exigirChave(schema);
  const { chat, historico } = await carregarConversa(schema, chatId);
  if (historico.length === 0) {
    const err = new Error('A conversa ainda não tem mensagens');
    err.codigo = 'sem_mensagens';
    throw err;
  }

  const config = (await getConfig(schema, chat.connection_id)) || {};
  const docsText = await getDocumentsText(schema);
  const system = buildSystemPrompt(config, docsText) +
    '\n\nATENÇÃO: você está SUGERINDO uma resposta para o ATENDENTE HUMANO revisar e enviar — sua saída não vai direto para o cliente. Responda com APENAS o texto da mensagem sugerida, sem aspas, sem comentários, sem prefixos como "Sugestão:".';

  const result = await generateConversationalReply(system, historico, '', keyInfo.key);
  if (!result?.text) throw new Error('A IA não retornou sugestão');

  logAiUsage(schema, {
    model: result.model,
    prompt_tokens: result.usage?.prompt_tokens,
    completion_tokens: result.usage?.completion_tokens,
    contact_number: chat.contact_phone,
  });
  return { texto: result.text };
};

// Resumo do atendimento: contexto, pedido do cliente, status e próximos passos.
const resumirConversa = async (schema, chatId) => {
  const keyInfo = await exigirChave(schema);
  const { chat, historico } = await carregarConversa(schema, chatId, 40);
  if (historico.length === 0) {
    const err = new Error('A conversa ainda não tem mensagens');
    err.codigo = 'sem_mensagens';
    throw err;
  }

  const transcript = historico
    .map((m) => `${m.role === 'assistant' ? 'Atendente' : 'Cliente'}: ${m.content}`)
    .join('\n');

  const system = 'Você resume atendimentos de WhatsApp para o atendente se situar rápido. ' +
    'Responda em português brasileiro, em até 6 linhas curtas, neste formato:\n' +
    'Assunto: ...\nO que o cliente quer: ...\nSituação atual: ...\nPróximo passo sugerido: ...\n' +
    'Seja fiel à conversa; não invente nada.';

  const result = await generateConversationalReply(system, [], transcript, keyInfo.key);
  if (!result?.text) throw new Error('A IA não retornou resumo');

  logAiUsage(schema, {
    model: result.model,
    prompt_tokens: result.usage?.prompt_tokens,
    completion_tokens: result.usage?.completion_tokens,
    contact_number: chat.contact_phone,
  });
  return { texto: result.text };
};

// Variações de mensagem para disparo: texto repetido em massa é assinatura de
// robô (o compliance bloqueia mensagem idêntica a partir de 30 números em 24h) —
// variar o texto por mensagem reduz risco de bloqueio do número.
const gerarVariacoes = async (schema, texto, quantidade) => {
  const keyInfo = await exigirChave(schema);
  const base = String(texto || '').trim();
  if (!base) {
    const err = new Error('Escreva a mensagem original antes de gerar variações');
    err.codigo = 'sem_texto';
    throw err;
  }
  const n = Math.min(5, Math.max(1, Number(quantidade) || 2));

  const system = 'Você cria variações de uma mensagem de WhatsApp para envio em massa. ' +
    'Cada variação deve preservar o sentido, o tom e o idioma da original, soando natural e humana, ' +
    'com estrutura e palavras diferentes entre si. ' +
    'PRESERVE EXATAMENTE qualquer placeholder entre chaves duplas, como {{nome}} ou {{primeiro_nome}} — não traduza, não remova, não altere. ' +
    'Responda APENAS com um array JSON de strings (uma por variação), sem markdown e sem comentários.';

  const result = await generateConversationalReply(
    system, [], `Mensagem original:\n${base}\n\nGere ${n} variações.`, keyInfo.key
  );
  if (!result?.text) throw new Error('A IA não retornou variações');

  // Parse defensivo: modelo pode devolver com cerca de código ou texto solto.
  let variacoes = null;
  const bruto = result.text.replace(/```json|```/g, '').trim();
  try {
    const parsed = JSON.parse(bruto);
    if (Array.isArray(parsed)) variacoes = parsed.map((v) => String(v).trim()).filter(Boolean);
  } catch (e) { /* cai no fallback por linhas */ }
  if (!variacoes || variacoes.length === 0) {
    variacoes = bruto.split('\n').map((l) => l.replace(/^\s*[-*\d.)\]]+\s*/, '').trim()).filter((l) => l.length > 10);
  }
  if (variacoes.length === 0) throw new Error('Não foi possível interpretar as variações geradas');

  // Placeholder sumiu numa variação? Descarta a variação, não o lote.
  const placeholders = (base.match(/\{\{\s*\w+\s*\}\}/g) || []);
  const validas = variacoes.filter((v) => placeholders.every((p) => v.includes(p.trim())));
  const finais = (validas.length > 0 ? validas : variacoes).slice(0, n);

  logAiUsage(schema, {
    model: result.model,
    prompt_tokens: result.usage?.prompt_tokens,
    completion_tokens: result.usage?.completion_tokens,
    contact_number: null,
  });
  return { variacoes: finais };
};

module.exports = { sugerirResposta, resumirConversa, gerarVariacoes };
