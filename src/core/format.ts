import type {
  CallOutcome,
  CallType,
  ClientStatus,
  LossReason,
  PaymentMethod,
  QuoteStatus,
  SalesChannel,
} from './types';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const brlCompactFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const numFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
});

export function formatCurrency(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return brlFormatter.format(safe);
}

export function formatCompactCurrency(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return brlCompactFormatter.format(safe);
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return numFormatter.format(safe);
}

export function formatPercent(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals).replace('.', ',')}%`;
}

export function formatMinutes(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (safe < 1 && safe > 0) {
    return `${Math.round(safe * 60)}s`;
  }
  return `${safe.toFixed(1).replace('.', ',')} min`;
}

export function formatDateBr(isoOrYmd: string): string {
  if (!isoOrYmd) return '-';
  const datePart = isoOrYmd.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return isoOrYmd;
  const [y, m, d] = parts;
  return `${d}/${m}/${y}`;
}

export function formatShortDateBr(isoOrYmd: string): string {
  if (!isoOrYmd) return '-';
  const datePart = isoOrYmd.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return isoOrYmd;
  const [, m, d] = parts;
  return `${d}/${m}`;
}

export function formatDateTimeBr(iso: string): string {
  if (!iso) return '-';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return formatDateBr(iso);
  const d = String(dt.getDate()).padStart(2, '0');
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${d}/${m} ${hh}:${mm}`;
}

export function formatPhoneHref(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('55') && digits.length >= 12) return `https://wa.me/${digits}`;
  return `https://wa.me/55${digits}`;
}

export function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export const STATUS_LABELS: Record<ClientStatus, string> = {
  ATIVO: 'Ativo',
  EM_QUEDA: 'Em Queda',
  RAC_INATIVO: 'RAC Inativo',
  PROSPECT: 'Prospect',
};

export const CHANNEL_LABELS: Record<SalesChannel, string> = {
  WHATSAPP: 'WhatsApp',
  TELEFONE: 'Telefone',
  BALCAO: 'Balcão',
  EXTERNO: 'Externo',
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  PIX: 'PIX',
  CARTAO: 'Cartão',
  DINHEIRO: 'Dinheiro',
  FATURADO: 'Faturado',
};

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  ABERTO: 'Aberto',
  FECHADO: 'Fechado',
  PERDIDO: 'Perdido',
};

export const LOSS_REASON_LABELS: Record<LossReason, string> = {
  PRECO: 'Preço',
  SEM_ESTOQUE: 'Sem estoque',
  PRAZO_ENTREGA: 'Prazo de entrega',
  SEM_RETORNO: 'Sem retorno',
  OUTRO: 'Outro',
};

export const CALL_TYPE_LABELS: Record<CallType, string> = {
  ROTINA_10_10: 'Rotina 10/10',
  RAC_RECUPERACAO: 'RAC Recuperação',
  POS_VENDA: 'Pós-Venda',
  PROSPECCAO: 'Prospecção',
};

export const CALL_OUTCOME_LABELS: Record<CallOutcome, string> = {
  ORCAMENTO_GERADO: 'Orçamento gerado',
  VENDA_FECHADA: 'Venda fechada',
  SEM_DEMANDA_HOJE: 'Sem demanda hoje',
  NAO_ATENDEU: 'Não atendeu',
  REAGENDADO: 'Reagendado',
};
