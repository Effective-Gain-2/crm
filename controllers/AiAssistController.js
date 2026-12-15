const { sugerirResposta, resumirConversa, gerarVariacoes } = require('../services/AiAssistService');

// Copiloto de IA do atendente. O schema vem SEMPRE do token (req.auth):
// nenhum destes endpoints aceita schema do corpo.

// Erros "de negócio" têm código e viram 400 com frase que a tela mostra;
// o resto é 500 genérico (o detalhe fica no log).
const MENSAGENS = {
  sem_chave: 'Nenhuma chave OpenAI configurada. Cadastre em Agente IA → Integrações.',
  chat_inexistente: 'Conversa não encontrada.',
  sem_mensagens: 'A conversa ainda não tem mensagens para a IA trabalhar.',
  sem_texto: 'Escreva a mensagem original antes de gerar variações.',
};

const responderErro = (res, error, acao) => {
  if (error.codigo && MENSAGENS[error.codigo]) {
    return res.status(400).json({ error: MENSAGENS[error.codigo] });
  }
  console.error(`IA ${acao}:`, error.message);
  return res.status(500).json({ error: `A IA não conseguiu ${acao}. Tente de novo em instantes.` });
};

const sugerirRespostaController = async (req, res) => {
  try {
    const { chat_id } = req.body || {};
    if (!chat_id) return res.status(400).json({ error: 'chat_id obrigatório' });
    const out = await sugerirResposta(req.auth.schema, chat_id);
    res.status(200).json(out);
  } catch (error) {
    responderErro(res, error, 'sugerir a resposta');
  }
};

const resumirConversaController = async (req, res) => {
  try {
    const { chat_id } = req.body || {};
    if (!chat_id) return res.status(400).json({ error: 'chat_id obrigatório' });
    const out = await resumirConversa(req.auth.schema, chat_id);
    res.status(200).json(out);
  } catch (error) {
    responderErro(res, error, 'resumir a conversa');
  }
};

const gerarVariacoesController = async (req, res) => {
  try {
    const { texto, quantidade } = req.body || {};
    const out = await gerarVariacoes(req.auth.schema, texto, quantidade);
    res.status(200).json(out);
  } catch (error) {
    responderErro(res, error, 'gerar as variações');
  }
};

module.exports = { sugerirRespostaController, resumirConversaController, gerarVariacoesController };
