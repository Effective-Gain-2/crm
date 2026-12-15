# Guia Muse (Meta) — base de conhecimento da equipe

> Atualizado em 15/12/2026, a partir da documentação oficial (platform.muse.ai,
> about.fb.com) e de catálogos de terceiros. O produto muda rápido: confirmar na
> fonte antes de decisões de produção.

## O que é

O **Muse** é o agente pessoal de IA da Meta (lançado em set/2026, no Brasil desde
03/12/2026, em português, 18+). Ele **executa tarefas** nos apps conectados —
e-mail, agenda, redes sociais, e serviços de parceiros — e continua trabalhando
em uma máquina virtual na nuvem da Meta depois que o usuário fecha o app.

Posicionamento que importa para nós:

- É assistente **do dono/time do negócio** (conteúdo, comentários, anúncios,
  análise de campanhas) — **não** é um atendente dos clientes finais. O
  atendimento ao cliente final continua sendo papel do agente de IA do CRM.
- Para atendimento em massa reativo (WhatsApp/Direct), a própria orientação de
  mercado é: continua exigindo a **API oficial da Meta** (nosso caminho das
  Fases 2–3).
- Uso inicial gratuito; a Meta começou a testar o Muse nos planos **Meta One**
  (a partir de US$ 11,99/mês) para recursos profissionais.
- Nenhuma publicação, mensagem ou verba é gasta sem aprovação do usuário
  (promessa oficial da Meta).

## Superfícies (onde o usuário fala com o Muse)

- **App Muse / site** — principal.
- **WhatsApp**: Configurações → Canais de mensagens → WhatsApp (ou pedir no
  chat para vincular). O Muse vira uma conversa na lista. Funciona só no
  celular principal; recurso marcado como em teste.
- **Facebook/Instagram/Threads**: conexão automática quando as contas estão na
  mesma **Central de Contas** — é lá que se gerencia QUAIS contas o Muse acessa.

## Conectores

- Diretório oficial em **Configurações → Conectores** (Planilhas Google,
  Outlook, Instagram, Facebook, Messenger + marcas parceiras).
- Relevantes para o nosso mundo (CRM/mensagem): Close, HubSpot, HighLevel,
  Spreeflo, Klaviyo, Zendesk, Airtable (via MCP oficial), Zapier, Gmail/Outlook/
  Google Calendar, Messenger e Instagram Messages (nativos).
- **WhatsApp NÃO é conector** — é superfície de conversa com o Muse.
- No Brasil: 25 conectores parceiros anunciados (Magalu, Shopee, Renner,
  Boticário, Natura, Carrefour, Rappi etc.), ativação gradual. Nenhum é CRM
  brasileiro — **espaço aberto para o nosso**.

## Conector personalizado / desenvolvedor (platform.muse.ai)

Documentação oficial: `platform.muse.ai/docs` (Connector Guidelines),
`/policies` e `/terms` (vigentes desde 01/12/2026).

- **Técnica**: "Connector Interface" aceita APIs, **servidores MCP**, SDKs e
  endpoints. Autenticação por OAuth (client credentials) ou API key. Fontes
  secundárias indicam MCP **remoto** (streamable HTTP) — a VM do Muse roda na
  nuvem, então servidor local não é alcançável.
- **Registro oficial**: submissão em 3 etapas (descrever produto → submeter
  para revisão → entrar no diretório). Exige **verificação de negócio**,
  política de privacidade pública, questionário de tratamento de dados,
  documentação de cada ferramenta e **conta de teste dedicada sem MFA/SMS**
  (disponível durante a revisão e enquanto o conector viver).
- **Classificação de ferramentas**: Read / Write / **Sensitive write**.
  Leituras e escritas comuns: o usuário aprova no primeiro uso (pode "sempre
  permitir"). Escrita sensível: aprovação **a cada uso** (sem "sempre").
- **Políticas que nos afetam DIRETO**:
  - ❌ **Bulk messaging proibido** ("initiating or conducting bulk-messaging
    campaigns or unsolicited outreach") → o conector do CRM pode expor
    LEITURA (funis, métricas de disparo, atendimentos, resumos) e ações
    unitárias; **nunca** acionar disparo em massa via Muse.
  - ❌ Extração de dados de amigos/seguidores/conexões de pessoas na Meta.
  - Processar só os dados necessários à solicitação; exclusão de dados quando
    o usuário pedir ou o conector for desligado.
  - Acesso não usado pode ser revogado após 28 dias; a Meta pode remover
    qualquer conector a qualquer momento.
- **Contradição em aberto**: a central de ajuda (segundo terceiros) sugere que
  conectores "personalizados" apontando para um MCP próprio não passam por
  revisão da Meta (o usuário conecta por URL e confia no operador); a
  documentação do portal exige submissão + revisão para entrar no diretório.
  Leitura provável: **conector privado por URL (sem revisão) ≠ conector
  publicado no diretório (com revisão)**. Validar na prática — a dinâmica que
  o Luiz está levantando no telefone ("conexão desenvolvedor") deve responder
  isso.

## Para desenvolvedores (modelos)

- **Meta Model API**: Muse Spark 1.1 em prévia pública (só EUA por enquanto),
  US$ 20 de créditos iniciais; Muse Wonder a US$ 4/1M tokens entrada e
  US$ 20/1M saída. Não é pré-requisito para conector — o conector usa o agente
  do próprio usuário.

## Estratégia para o nosso CRM (multi-contas de clientes)

1. **Curto prazo** (depende da dinâmica que o Luiz traz da outra conversa):
   conector privado por URL — expor o CRM como **servidor MCP remoto**
   (HTTPS público) com ferramentas de LEITURA: resumo do funil, métricas de
   disparo, atendimentos pendentes, desempenho por canal. Cada cliente conecta
   a própria Muse ao conector com a credencial (token) da própria empresa —
   isso resolve "várias contas": 1 conector, N tenants, cada Muse enxerga só o
   schema do seu token.
2. **Médio prazo**: submeter o conector ao diretório oficial (verificação de
   negócio da Effective Gain + política de privacidade pública + conta de
   teste) — vira vitrine: "CRM brasileiro com conector Muse".
3. **Nunca** expor disparo em massa via Muse (política proíbe); geração de
   conteúdo sugerida pela Muse entra no CRM como RASCUNHO de modelo de
   mensagem, e o disparo continua sendo acionado dentro do CRM.

## Fontes

- https://about.fb.com/br/news/2026/09/conheca-o-muse-o-primeiro-agente-de-ia-pessoal-do-mundo-feito-para-todos/
- https://platform.muse.ai (+ /docs, /policies, /terms)
- https://postfa.st/blog/meta-muse-connectors-list (catálogo, 13/12/2026)
- https://www.hostgator.com.br/blog/muse-meta/ (configuração no Brasil)
- https://olhardigital.com.br/2026/12/10/inteligencia-artificial/meta-amplia-ia-do-muse-para-ajudar-pequenas-empresas-a-administrar-negocios
- https://blog.openreplay.com/pt/primeiro-olhar-meta-muse/ (relato MCP remoto)
