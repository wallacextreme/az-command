import { db } from '../db/schema';
import { computeDailyHuddleSummary, computeDelta } from './analytics';
import {
  addMonths,
  endOfMonth,
  isoToLocalDateStr,
  startOfMonth,
  toLocalDateStr,
} from './dates';
import type {
  CallOutcome,
  CallRecord,
  CallType,
  Client,
  ClientStatus,
  ClientTier,
  DailyHuddle,
  DatasetSnapshot,
  HuddleShift,
  LossReason,
  PaymentMethod,
  Quote,
  QuoteStatus,
  Sale,
  SalesChannel,
} from './types';

export const ECOSYSTEM_SCHEMA_VERSION = 'az-ecosystem-v1' as const;
export const DEFAULT_PLAYBOOK_URL = 'https://wallacextreme.github.io/az-playbook/';
const PLAYBOOK_URL_STORAGE_KEY = 'az_command_playbook_url_v1';

export interface EcosystemClientSummary {
  id: string;
  name: string;
  contactName: string;
  phoneWhatsApp: string;
  region: string;
  tier: ClientTier;
  status: ClientStatus;
  monthlyGoal: number;
  lastMonthRevenue: number;
  currentMonthRevenue: number;
  compDeltaPct: number;
}

export interface EcosystemTodayTargets {
  dailyRevenueGoal: number;
  dailyRevenueSoFar: number;
  callsDoneToday: number;
}

export interface CommandToPlaybookEnvelope {
  schema: typeof ECOSYSTEM_SCHEMA_VERSION;
  source: 'AZ-COMMAND';
  exportedAt: string;
  payload: {
    clients: EcosystemClientSummary[];
    todayTargets: EcosystemTodayTargets;
  };
}

export interface PlaybookIncomingCall {
  clientId?: string | number;
  clientName?: string;
  date: string;
  type: CallType;
  outcome: CallOutcome;
  nextActionDate?: string;
  notes: string;
}

export interface PlaybookIncomingQuote {
  clientId?: string | number;
  clientName?: string;
  sellerName: string;
  date: string;
  channel: SalesChannel;
  estimatedValue: number;
  status: QuoteStatus;
  lossReason?: LossReason;
  whatsappResponseMinutes: number;
  notes: string;
}

export interface PlaybookIncomingSale {
  clientId?: string | number;
  clientName?: string;
  sellerName: string;
  date: string;
  channel: SalesChannel;
  totalValue: number;
  itemsCount: number;
  hasCrossSell: boolean;
  crossSellValue: number;
  campaignTag: string;
  paymentMethod: PaymentMethod;
}

export interface PlaybookIncomingRacPlan {
  clientId?: string | number;
  clientName?: string;
  racActionPlan: string;
  racDueDate?: string;
  status?: ClientStatus;
}

export interface PlaybookIncomingHuddle {
  date: string;
  shift: HuddleShift;
  revenueSoFar: number;
  gapToGoal: number;
  priorityClients: string[];
  blockers: string;
  actionPlan: string;
}

export interface PlaybookToCommandEnvelope {
  schema: typeof ECOSYSTEM_SCHEMA_VERSION;
  source: 'AZ-PLAYBOOK';
  exportedAt: string;
  payload: {
    calls: PlaybookIncomingCall[];
    quotes: PlaybookIncomingQuote[];
    sales: PlaybookIncomingSale[];
    racPlans: PlaybookIncomingRacPlan[];
    huddles: PlaybookIncomingHuddle[];
  };
}

export interface EcosystemExportResult {
  filename: string;
  clientsCount: number;
  todayTargets: EcosystemTodayTargets;
}

export interface EcosystemImportResult {
  callsAdded: number;
  quotesAdded: number;
  salesAdded: number;
  racPlansUpdated: number;
  huddlesAdded: number;
  duplicatesSkipped: number;
  unmatchedSkipped: number;
}

const VALID_CLIENT_STATUSES: ReadonlySet<string> = new Set<ClientStatus>([
  'ATIVO',
  'EM_QUEDA',
  'RAC_INATIVO',
  'PROSPECT',
]);
const VALID_CHANNELS: ReadonlySet<string> = new Set<SalesChannel>([
  'WHATSAPP',
  'TELEFONE',
  'BALCAO',
  'EXTERNO',
]);
const VALID_PAYMENTS: ReadonlySet<string> = new Set<PaymentMethod>([
  'PIX',
  'CARTAO',
  'DINHEIRO',
  'FATURADO',
]);
const VALID_QUOTE_STATUSES: ReadonlySet<string> = new Set<QuoteStatus>([
  'ABERTO',
  'FECHADO',
  'PERDIDO',
]);
const VALID_LOSS_REASONS: ReadonlySet<string> = new Set<LossReason>([
  'PRECO',
  'SEM_ESTOQUE',
  'PRAZO_ENTREGA',
  'SEM_RETORNO',
  'OUTRO',
]);
const VALID_CALL_TYPES: ReadonlySet<string> = new Set<CallType>([
  'ROTINA_10_10',
  'RAC_RECUPERACAO',
  'POS_VENDA',
  'PROSPECCAO',
]);
const VALID_CALL_OUTCOMES: ReadonlySet<string> = new Set<CallOutcome>([
  'ORCAMENTO_GERADO',
  'VENDA_FECHADA',
  'SEM_DEMANDA_HOJE',
  'NAO_ATENDEU',
  'REAGENDADO',
]);
const VALID_HUDDLE_SHIFTS: ReadonlySet<string> = new Set<HuddleShift>(['MEIO_DIA', 'FIM_DIA']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isValidDateString(value: unknown): value is string {
  if (!isNonEmptyString(value)) return false;
  return !Number.isNaN(Date.parse(value));
}

function hasClientRef(item: Record<string, unknown>): boolean {
  const idVal = item['clientId'];
  const nameVal = item['clientName'];
  const validId =
    (typeof idVal === 'number' && Number.isFinite(idVal)) || isNonEmptyString(idVal);
  return validId || isNonEmptyString(nameVal);
}

function round1(val: number): number {
  return Number.isFinite(val) ? Math.round(val * 10) / 10 : 0;
}

function round2(val: number): number {
  return Number.isFinite(val) ? Math.round(val * 100) / 100 : 0;
}

export function validatePlaybookUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Informe uma URL válida começando com https:// ou http://.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Protocolo não permitido. Use apenas https:// ou http://.');
  }
  return parsed.toString();
}

export function getPlaybookUrl(): string {
  try {
    const raw = localStorage.getItem(PLAYBOOK_URL_STORAGE_KEY);
    if (raw === null) return DEFAULT_PLAYBOOK_URL;
    return validatePlaybookUrl(raw);
  } catch {
    return DEFAULT_PLAYBOOK_URL;
  }
}

export function savePlaybookUrl(raw: string): string {
  const validated = validatePlaybookUrl(raw);
  try {
    localStorage.setItem(PLAYBOOK_URL_STORAGE_KEY, validated);
  } catch {
    throw new Error('Não foi possível salvar a URL do AZ-PLAYBOOK neste navegador.');
  }
  return validated;
}

function triggerJsonDownload(payload: CommandToPlaybookEnvelope, filename: string): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildCommandToPlaybookPayload(
  dataset: DatasetSnapshot,
  now: Date = new Date(),
): CommandToPlaybookEnvelope {
  const today = toLocalDateStr(now);
  const mStart = startOfMonth(today);
  const pmRef = addMonths(mStart, -1);
  const pmStart = startOfMonth(pmRef);
  const pmEnd = endOfMonth(pmRef);

  const currentMonthByClient = new Map<number, number>();
  const lastMonthByClient = new Map<number, number>();

  for (const sale of dataset.sales) {
    const d = isoToLocalDateStr(sale.date);
    if (d >= mStart && d <= today) {
      currentMonthByClient.set(
        sale.clientId,
        (currentMonthByClient.get(sale.clientId) ?? 0) + sale.totalValue,
      );
    } else if (d >= pmStart && d <= pmEnd) {
      lastMonthByClient.set(
        sale.clientId,
        (lastMonthByClient.get(sale.clientId) ?? 0) + sale.totalValue,
      );
    }
  }

  const clients: EcosystemClientSummary[] = dataset.clients.map((client) => {
    const numericId = client.id ?? -1;
    const currentMonthRevenue = round2(currentMonthByClient.get(numericId) ?? 0);
    const lastMonthRevenue = round2(lastMonthByClient.get(numericId) ?? 0);
    const delta = computeDelta(currentMonthRevenue, lastMonthRevenue);
    const compDeltaPct = delta.pct === null ? (currentMonthRevenue > 0 ? 100 : 0) : round1(delta.pct);

    return {
      id: String(client.id ?? ''),
      name: client.name,
      contactName: client.contactName,
      phoneWhatsApp: client.phoneWhatsApp,
      region: client.region,
      tier: client.tier,
      status: client.status,
      monthlyGoal: round2(client.monthlyGoal),
      lastMonthRevenue,
      currentMonthRevenue,
      compDeltaPct,
    };
  });

  const huddle = computeDailyHuddleSummary(dataset, now);

  return {
    schema: ECOSYSTEM_SCHEMA_VERSION,
    source: 'AZ-COMMAND',
    exportedAt: now.toISOString(),
    payload: {
      clients,
      todayTargets: {
        dailyRevenueGoal: round2(huddle.dailyGoal),
        dailyRevenueSoFar: round2(huddle.revenueSoFar),
        callsDoneToday: huddle.callsToday,
      },
    },
  };
}

export function exportForPlaybookJson(
  dataset: DatasetSnapshot,
  now: Date = new Date(),
): EcosystemExportResult {
  const envelope = buildCommandToPlaybookPayload(dataset, now);
  const filename = `az-command-to-playbook-${toLocalDateStr(now)}.json`;
  triggerJsonDownload(envelope, filename);
  return {
    filename,
    clientsCount: envelope.payload.clients.length,
    todayTargets: envelope.payload.todayTargets,
  };
}

function validateCallsArray(raw: unknown): PlaybookIncomingCall[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error('Campo "payload.calls" inválido (esperado array).');
  const out: PlaybookIncomingCall[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!isRecord(item)) throw new Error(`Ligação inválida em payload.calls[${i}].`);
    if (!hasClientRef(item)) {
      throw new Error(`payload.calls[${i}] exige "clientId" ou "clientName".`);
    }
    if (!isValidDateString(item['date'])) {
      throw new Error(`Data inválida em payload.calls[${i}].`);
    }
    const type = item['type'];
    const outcome = item['outcome'];
    if (typeof type !== 'string' || !VALID_CALL_TYPES.has(type)) {
      throw new Error(`Tipo inválido em payload.calls[${i}].`);
    }
    if (typeof outcome !== 'string' || !VALID_CALL_OUTCOMES.has(outcome)) {
      throw new Error(`Resultado inválido em payload.calls[${i}].`);
    }
    const nextAction = item['nextActionDate'];
    if (nextAction !== undefined && nextAction !== '' && !isValidDateString(nextAction)) {
      throw new Error(`Data "nextActionDate" inválida em payload.calls[${i}].`);
    }
    out.push({
      clientId:
        typeof item['clientId'] === 'number' || typeof item['clientId'] === 'string'
          ? item['clientId']
          : undefined,
      clientName: typeof item['clientName'] === 'string' ? item['clientName'] : undefined,
      date: item['date'],
      type: type as CallType,
      outcome: outcome as CallOutcome,
      nextActionDate: typeof nextAction === 'string' && nextAction ? nextAction : undefined,
      notes: typeof item['notes'] === 'string' ? item['notes'] : '',
    });
  }
  return out;
}

function validateQuotesArray(raw: unknown): PlaybookIncomingQuote[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error('Campo "payload.quotes" inválido (esperado array).');
  const out: PlaybookIncomingQuote[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!isRecord(item)) throw new Error(`Orçamento inválido em payload.quotes[${i}].`);
    if (!hasClientRef(item)) {
      throw new Error(`payload.quotes[${i}] exige "clientId" ou "clientName".`);
    }
    if (!isValidDateString(item['date'])) {
      throw new Error(`Data inválida em payload.quotes[${i}].`);
    }
    const channel = item['channel'];
    const status = item['status'];
    const lossReason = item['lossReason'];
    if (typeof channel !== 'string' || !VALID_CHANNELS.has(channel)) {
      throw new Error(`Canal inválido em payload.quotes[${i}].`);
    }
    if (typeof status !== 'string' || !VALID_QUOTE_STATUSES.has(status)) {
      throw new Error(`Status inválido em payload.quotes[${i}].`);
    }
    if (lossReason !== undefined && (typeof lossReason !== 'string' || !VALID_LOSS_REASONS.has(lossReason))) {
      throw new Error(`Motivo de perda inválido em payload.quotes[${i}].`);
    }
    if (!isFiniteNumber(item['estimatedValue']) || item['estimatedValue'] < 0) {
      throw new Error(`Valor estimado inválido em payload.quotes[${i}].`);
    }
    const waMin = item['whatsappResponseMinutes'] ?? 0;
    if (!isFiniteNumber(waMin) || waMin < 0) {
      throw new Error(`Tempo de resposta WhatsApp inválido em payload.quotes[${i}].`);
    }
    out.push({
      clientId:
        typeof item['clientId'] === 'number' || typeof item['clientId'] === 'string'
          ? item['clientId']
          : undefined,
      clientName: typeof item['clientName'] === 'string' ? item['clientName'] : undefined,
      sellerName: isNonEmptyString(item['sellerName']) ? item['sellerName'] : 'AZ-PLAYBOOK',
      date: item['date'],
      channel: channel as SalesChannel,
      estimatedValue: round2(item['estimatedValue']),
      status: status as QuoteStatus,
      lossReason: typeof lossReason === 'string' ? (lossReason as LossReason) : undefined,
      whatsappResponseMinutes: round1(waMin),
      notes: typeof item['notes'] === 'string' ? item['notes'] : '',
    });
  }
  return out;
}

function validateSalesArray(raw: unknown): PlaybookIncomingSale[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error('Campo "payload.sales" inválido (esperado array).');
  const out: PlaybookIncomingSale[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!isRecord(item)) throw new Error(`Venda inválida em payload.sales[${i}].`);
    if (!hasClientRef(item)) {
      throw new Error(`payload.sales[${i}] exige "clientId" ou "clientName".`);
    }
    if (!isValidDateString(item['date'])) {
      throw new Error(`Data inválida em payload.sales[${i}].`);
    }
    const channel = item['channel'];
    const payment = item['paymentMethod'];
    if (typeof channel !== 'string' || !VALID_CHANNELS.has(channel)) {
      throw new Error(`Canal inválido em payload.sales[${i}].`);
    }
    if (typeof payment !== 'string' || !VALID_PAYMENTS.has(payment)) {
      throw new Error(`Pagamento inválido em payload.sales[${i}].`);
    }
    if (!isFiniteNumber(item['totalValue']) || item['totalValue'] <= 0) {
      throw new Error(`Valor total inválido em payload.sales[${i}].`);
    }
    const itemsCount = item['itemsCount'] ?? 1;
    if (!isFiniteNumber(itemsCount) || itemsCount < 1) {
      throw new Error(`Quantidade de itens inválida em payload.sales[${i}].`);
    }
    const hasCrossSell = item['hasCrossSell'] === true;
    const csValue = item['crossSellValue'] ?? 0;
    if (!isFiniteNumber(csValue) || csValue < 0) {
      throw new Error(`Valor de venda agregada inválido em payload.sales[${i}].`);
    }
    out.push({
      clientId:
        typeof item['clientId'] === 'number' || typeof item['clientId'] === 'string'
          ? item['clientId']
          : undefined,
      clientName: typeof item['clientName'] === 'string' ? item['clientName'] : undefined,
      sellerName: isNonEmptyString(item['sellerName']) ? item['sellerName'] : 'AZ-PLAYBOOK',
      date: item['date'],
      channel: channel as SalesChannel,
      totalValue: round2(item['totalValue']),
      itemsCount: Math.max(1, Math.round(itemsCount)),
      hasCrossSell,
      crossSellValue: hasCrossSell ? round2(csValue) : 0,
      campaignTag: typeof item['campaignTag'] === 'string' ? item['campaignTag'] : '',
      paymentMethod: payment as PaymentMethod,
    });
  }
  return out;
}

function validateRacPlansArray(raw: unknown): PlaybookIncomingRacPlan[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error('Campo "payload.racPlans" inválido (esperado array).');
  const out: PlaybookIncomingRacPlan[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!isRecord(item)) throw new Error(`Plano RAC inválido em payload.racPlans[${i}].`);
    if (!hasClientRef(item)) {
      throw new Error(`payload.racPlans[${i}] exige "clientId" ou "clientName".`);
    }
    if (typeof item['racActionPlan'] !== 'string') {
      throw new Error(`Texto "racActionPlan" inválido em payload.racPlans[${i}].`);
    }
    const due = item['racDueDate'];
    if (due !== undefined && due !== '' && !isValidDateString(due)) {
      throw new Error(`Data "racDueDate" inválida em payload.racPlans[${i}].`);
    }
    const status = item['status'];
    if (status !== undefined && (typeof status !== 'string' || !VALID_CLIENT_STATUSES.has(status))) {
      throw new Error(`Status inválido em payload.racPlans[${i}].`);
    }
    out.push({
      clientId:
        typeof item['clientId'] === 'number' || typeof item['clientId'] === 'string'
          ? item['clientId']
          : undefined,
      clientName: typeof item['clientName'] === 'string' ? item['clientName'] : undefined,
      racActionPlan: item['racActionPlan'].trim(),
      racDueDate: typeof due === 'string' && due ? due.slice(0, 10) : undefined,
      status: typeof status === 'string' ? (status as ClientStatus) : undefined,
    });
  }
  return out;
}

function validateHuddlesArray(raw: unknown): PlaybookIncomingHuddle[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error('Campo "payload.huddles" inválido (esperado array).');
  const out: PlaybookIncomingHuddle[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!isRecord(item)) throw new Error(`Alinhamento inválido em payload.huddles[${i}].`);
    if (!isValidDateString(item['date'])) {
      throw new Error(`Data inválida em payload.huddles[${i}].`);
    }
    const shift = item['shift'];
    if (typeof shift !== 'string' || !VALID_HUDDLE_SHIFTS.has(shift)) {
      throw new Error(`Turno inválido em payload.huddles[${i}].`);
    }
    const revenueSoFar = item['revenueSoFar'] ?? 0;
    const gapToGoal = item['gapToGoal'] ?? 0;
    if (!isFiniteNumber(revenueSoFar) || !isFiniteNumber(gapToGoal)) {
      throw new Error(`Valores numéricos inválidos em payload.huddles[${i}].`);
    }
    const rawPriorities = item['priorityClients'] ?? [];
    if (!Array.isArray(rawPriorities) || !rawPriorities.every((p) => typeof p === 'string')) {
      throw new Error(`Lista "priorityClients" inválida em payload.huddles[${i}].`);
    }
    out.push({
      date: item['date'].slice(0, 10),
      shift: shift as HuddleShift,
      revenueSoFar: round2(revenueSoFar),
      gapToGoal: round2(gapToGoal),
      priorityClients: rawPriorities,
      blockers: typeof item['blockers'] === 'string' ? item['blockers'].trim() : '',
      actionPlan: typeof item['actionPlan'] === 'string' ? item['actionPlan'].trim() : '',
    });
  }
  return out;
}

export function parsePlaybookToCommandEnvelope(rawText: string): PlaybookToCommandEnvelope {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Arquivo JSON inválido ou corrompido. Nada foi gravado no banco.');
  }

  if (!isRecord(parsed)) {
    throw new Error('Estrutura do arquivo inválida (esperado objeto JSON). Nada foi gravado.');
  }

  const schema = parsed['schema'];
  if (schema !== ECOSYSTEM_SCHEMA_VERSION) {
    throw new Error(
      `Versão de contrato incompatível ("${String(schema ?? 'ausente')}"). Esperado "${ECOSYSTEM_SCHEMA_VERSION}". Nada foi gravado.`,
    );
  }

  const source = parsed['source'];
  if (source === 'AZ-COMMAND') {
    throw new Error(
      'Este arquivo foi exportado pelo próprio AZ-COMMAND. Importe-o no AZ-PLAYBOOK.',
    );
  }
  if (source !== 'AZ-PLAYBOOK') {
    throw new Error(
      `Origem não reconhecida ("${String(source ?? 'ausente')}"). Esperado "AZ-PLAYBOOK". Nada foi gravado.`,
    );
  }

  if (!isValidDateString(parsed['exportedAt'])) {
    throw new Error('Campo "exportedAt" inválido ou ausente. Nada foi gravado.');
  }

  const rawPayload = parsed['payload'];
  if (!isRecord(rawPayload)) {
    throw new Error('Bloco "payload" ausente ou inválido. Nada foi gravado.');
  }

  const recognizedKeys = ['calls', 'quotes', 'sales', 'racPlans', 'huddles', 'clients'];
  const hasAnyRecognized = recognizedKeys.some((k) => k in rawPayload);
  if (!hasAnyRecognized) {
    throw new Error(
      'Nenhum bloco compatível encontrado no payload (calls, quotes, sales, racPlans ou huddles). Nada foi gravado.',
    );
  }

  return {
    schema: ECOSYSTEM_SCHEMA_VERSION,
    source: 'AZ-PLAYBOOK',
    exportedAt: parsed['exportedAt'],
    payload: {
      calls: validateCallsArray(rawPayload['calls']),
      quotes: validateQuotesArray(rawPayload['quotes']),
      sales: validateSalesArray(rawPayload['sales']),
      racPlans: validateRacPlansArray(rawPayload['racPlans']),
      huddles: validateHuddlesArray(rawPayload['huddles']),
    },
  };
}

function buildClientResolver(clients: Client[]): (idRef?: string | number, nameRef?: string) => Client | null {
  const byId = new Map<number, Client>();
  const byName = new Map<string, Client>();
  for (const client of clients) {
    if (client.id !== undefined) byId.set(client.id, client);
    byName.set(client.name.trim().toLowerCase(), client);
  }

  return (idRef?: string | number, nameRef?: string): Client | null => {
    if (idRef !== undefined && idRef !== '') {
      const numeric = typeof idRef === 'number' ? idRef : Number(idRef);
      if (Number.isFinite(numeric)) {
        const match = byId.get(numeric);
        if (match) return match;
      }
    }
    if (nameRef && nameRef.trim()) {
      return byName.get(nameRef.trim().toLowerCase()) ?? null;
    }
    return null;
  };
}

export async function importFromPlaybookJson(rawText: string): Promise<EcosystemImportResult> {
  // Validação completa ANTES de abrir qualquer transação no IndexedDB
  const envelope = parsePlaybookToCommandEnvelope(rawText);

  return db.transaction(
    'rw',
    [db.clients, db.calls, db.quotes, db.sales, db.dailyHuddles],
    async () => {
      const [clients, existingCalls, existingQuotes, existingSales, existingHuddles] =
        await Promise.all([
          db.clients.toArray(),
          db.calls.toArray(),
          db.quotes.toArray(),
          db.sales.toArray(),
          db.dailyHuddles.toArray(),
        ]);

      const resolveClient = buildClientResolver(clients);

      const callKeys = new Set(
        existingCalls.map((c) => `${c.clientId}|${c.date}|${c.type}|${c.outcome}`),
      );
      const quoteKeys = new Set(
        existingQuotes.map((q) => `${q.clientId}|${q.date}|${q.estimatedValue}`),
      );
      const saleKeys = new Set(
        existingSales.map((s) => `${s.clientId}|${s.date}|${s.totalValue}`),
      );
      const huddleKeys = new Set(existingHuddles.map((h) => `${h.date}|${h.shift}`));

      let callsAdded = 0;
      let quotesAdded = 0;
      let salesAdded = 0;
      let racPlansUpdated = 0;
      let huddlesAdded = 0;
      let duplicatesSkipped = 0;
      let unmatchedSkipped = 0;

      const newCalls: Array<Omit<CallRecord, 'id'>> = [];
      for (const item of envelope.payload.calls) {
        const client = resolveClient(item.clientId, item.clientName);
        if (!client || client.id === undefined) {
          unmatchedSkipped += 1;
          continue;
        }
        const key = `${client.id}|${item.date}|${item.type}|${item.outcome}`;
        if (callKeys.has(key)) {
          duplicatesSkipped += 1;
          continue;
        }
        callKeys.add(key);
        newCalls.push({
          clientId: client.id,
          date: item.date,
          type: item.type,
          outcome: item.outcome,
          nextActionDate: item.nextActionDate,
          notes: item.notes,
        });
      }
      if (newCalls.length > 0) {
        await db.calls.bulkAdd(newCalls);
        callsAdded = newCalls.length;
      }

      const newQuotes: Array<Omit<Quote, 'id'>> = [];
      for (const item of envelope.payload.quotes) {
        const client = resolveClient(item.clientId, item.clientName);
        if (!client || client.id === undefined) {
          unmatchedSkipped += 1;
          continue;
        }
        const key = `${client.id}|${item.date}|${item.estimatedValue}`;
        if (quoteKeys.has(key)) {
          duplicatesSkipped += 1;
          continue;
        }
        quoteKeys.add(key);
        newQuotes.push({
          clientId: client.id,
          sellerName: item.sellerName,
          date: item.date,
          channel: item.channel,
          estimatedValue: item.estimatedValue,
          status: item.status,
          lossReason: item.lossReason,
          whatsappResponseMinutes: item.whatsappResponseMinutes,
          notes: item.notes,
        });
      }
      if (newQuotes.length > 0) {
        await db.quotes.bulkAdd(newQuotes);
        quotesAdded = newQuotes.length;
      }

      const newSales: Array<Omit<Sale, 'id'>> = [];
      for (const item of envelope.payload.sales) {
        const client = resolveClient(item.clientId, item.clientName);
        if (!client || client.id === undefined) {
          unmatchedSkipped += 1;
          continue;
        }
        const key = `${client.id}|${item.date}|${item.totalValue}`;
        if (saleKeys.has(key)) {
          duplicatesSkipped += 1;
          continue;
        }
        saleKeys.add(key);
        newSales.push({
          clientId: client.id,
          sellerName: item.sellerName,
          date: item.date,
          channel: item.channel,
          totalValue: item.totalValue,
          itemsCount: item.itemsCount,
          hasCrossSell: item.hasCrossSell,
          crossSellValue: item.crossSellValue,
          campaignTag: item.campaignTag,
          paymentMethod: item.paymentMethod,
        });
      }
      if (newSales.length > 0) {
        await db.sales.bulkAdd(newSales);
        salesAdded = newSales.length;
      }

      for (const item of envelope.payload.racPlans) {
        const client = resolveClient(item.clientId, item.clientName);
        if (!client || client.id === undefined) {
          unmatchedSkipped += 1;
          continue;
        }
        await db.clients.update(client.id, {
          racActionPlan: item.racActionPlan,
          ...(item.racDueDate !== undefined ? { racDueDate: item.racDueDate } : {}),
          ...(item.status !== undefined ? { status: item.status } : {}),
        });
        racPlansUpdated += 1;
      }

      const newHuddles: Array<Omit<DailyHuddle, 'id'>> = [];
      for (const item of envelope.payload.huddles) {
        const key = `${item.date}|${item.shift}`;
        if (huddleKeys.has(key)) {
          duplicatesSkipped += 1;
          continue;
        }
        huddleKeys.add(key);
        newHuddles.push({
          date: item.date,
          shift: item.shift,
          revenueSoFar: item.revenueSoFar,
          gapToGoal: item.gapToGoal,
          priorityClients: item.priorityClients,
          blockers: item.blockers,
          actionPlan: item.actionPlan,
        });
      }
      if (newHuddles.length > 0) {
        await db.dailyHuddles.bulkAdd(newHuddles);
        huddlesAdded = newHuddles.length;
      }

      return {
        callsAdded,
        quotesAdded,
        salesAdded,
        racPlansUpdated,
        huddlesAdded,
        duplicatesSkipped,
        unmatchedSkipped,
      };
    },
  );
}
