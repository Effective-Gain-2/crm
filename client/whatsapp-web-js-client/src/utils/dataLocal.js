// Datas de agendamento de disparo — sempre no fuso DO NAVEGADOR do operador.
//
// Dois defeitos conviviam aqui:
//  - O prefill da edição usava toISOString() (UTC) para a data e toTimeString()
//    (local) para a hora: um disparo das 22h BRT abria na edição como dia
//    seguinte às 22h, e um "salvar" sem mexer em nada REAGENDAVA o envio em
//    massa 24h para frente.
//  - O envio mandava o offset -03:00 fixo: operador fora de UTC-3 agendava com
//    uma hora ou mais de deslocamento, e a validação de "hora no passado"
//    errava pelo mesmo motivo.

// timestamp (ms) -> { date: 'AAAA-MM-DD', time: 'HH:MM' } no relógio local.
export const timestampParaInputs = (ts) => {
  const d = new Date(Number(ts));
  if (Number.isNaN(d.getTime())) return { date: '', time: '' };
  const p = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    time: `${p(d.getHours())}:${p(d.getMinutes())}`,
  };
};

// 'AAAA-MM-DD' + 'HH:MM' -> ISO com o offset REAL do navegador naquela data
// (ex.: 2026-12-15T08:15:00-03:00). O servidor faz new Date(string), então o
// offset explícito garante o instante exato que o operador viu na tela.
export const inputsParaISO = (dateStr, timeStr) => {
  if (!dateStr || !timeStr) return '';
  // Sem offset, o JS interpreta como hora LOCAL — é daqui que sai o offset certo
  // para a data escolhida (cobre regiões que ainda têm horário de verão).
  const local = new Date(`${dateStr}T${timeStr}:00`);
  if (Number.isNaN(local.getTime())) return '';
  const min = -local.getTimezoneOffset();
  const sinal = min >= 0 ? '+' : '-';
  const abs = Math.abs(min);
  const p = (n) => String(n).padStart(2, '0');
  return `${dateStr}T${timeStr}:00${sinal}${p(Math.floor(abs / 60))}:${p(abs % 60)}`;
};

// Instante (ms) dos inputs, para validações como "hora no passado".
export const inputsParaTimestamp = (dateStr, timeStr) => {
  if (!dateStr || !timeStr) return NaN;
  return new Date(`${dateStr}T${timeStr}:00`).getTime();
};
