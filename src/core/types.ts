export type ClientTier = 'A' | 'B' | 'C';
export type ClientStatus = 'ATIVO' | 'EM_QUEDA' | 'RAC_INATIVO' | 'PROSPECT';
export type SalesChannel = 'WHATSAPP' | 'TELEFONE' | 'BALCAO' | 'EXTERNO';
export type PaymentMethod = 'PIX' | 'CARTAO' | 'DINHEIRO' | 'FATURADO';
export type QuoteStatus = 'ABERTO' | 'FECHADO' | 'PERDIDO';
export type LossReason = 'PRECO' | 'SEM_ESTOQUE' | 'PRAZO_ENTREGA' | 'SEM_RETORNO' | 'OUTRO';
export type CallType = 'ROTINA_10_10' | 'RAC_RECUPERACAO' | 'POS_VENDA' | 'PROSPECCAO';
export type CallOutcome =
  | 'ORCAMENTO_GERADO'
  | 'VENDA_FECHADA'
  | 'SEM_DEMANDA_HOJE'
  | 'NAO_ATENDEU'
  | 'REAGENDADO';
export type GoalScope = 'LOJA' | 'VENDEDOR' | 'CAMPANHA';
export type HuddleShift = 'MEIO_DIA' | 'FIM_DIA';

export type PeriodPreset =
  | 'TODAY'
  | 'YESTERDAY'
  | 'LAST_7'
  | 'THIS_MONTH'
  | 'PREV_MONTH'
  | 'QUARTER'
  | 'YEAR'
  | 'CUSTOM';

export type CompMode = 'OFF' | 'PREVIOUS_PERIOD' | 'PREVIOUS_YEAR';
export type TriStateFilter = 'ALL' | 'YES' | 'NO';

export type AppRoute =
  | 'dashboard'
  | 'clients'
  | 'client-xray'
  | 'operations'
  | 'huddle'
  | 'cash'
  | 'settings';

export type OperationsTab = 'sales' | 'quotes' | 'calls' | 'deliveries';
export type ThemeMode = 'dark' | 'light';

export interface Client {
  id?: number;
  name: string;
  contactName: string;
  phoneWhatsApp: string;
  region: string;
  tier: ClientTier;
  status: ClientStatus;
  monthlyGoal: number;
  notes: string;
  createdAt: string;
  racActionPlan?: string;
  racDueDate?: string;
}

export interface Sale {
  id?: number;
  clientId: number;
  sellerName: string;
  date: string;
  channel: SalesChannel;
  totalValue: number;
  itemsCount: number;
  hasCrossSell: boolean;
  crossSellValue: number;
  campaignTag: string;
  paymentMethod: PaymentMethod;
  quoteId?: number;
}

export interface Quote {
  id?: number;
  clientId: number;
  sellerName: string;
  date: string;
  channel: SalesChannel;
  estimatedValue: number;
  status: QuoteStatus;
  lossReason?: LossReason;
  whatsappResponseMinutes: number;
  notes: string;
}

export interface CallRecord {
  id?: number;
  clientId: number;
  date: string;
  type: CallType;
  outcome: CallOutcome;
  nextActionDate?: string;
  notes: string;
}

export interface Delivery {
  id?: number;
  saleId?: number;
  clientId: number;
  courierName: string;
  dispatchedAt: string;
  deliveredAt?: string;
  targetMinutes: number;
  actualMinutes: number;
  isDelayed: boolean;
  correctPartFirstTime: boolean;
  returnReason?: string;
}

export interface Goal {
  id?: number;
  period: string;
  scope: GoalScope;
  targetName: string;
  revenueGoal: number;
  conversionGoalPct: number;
  crossSellGoalPct: number;
  callsDailyGoal: number;
  maxWhatsappSlaMin: number;
  maxDeliverySlaMin: number;
}

export interface DailyHuddle {
  id?: number;
  date: string;
  shift: HuddleShift;
  revenueSoFar: number;
  gapToGoal: number;
  priorityClients: string[];
  blockers: string;
  actionPlan: string;
}

export interface CashControl {
  id?: number;
  date: string;
  openingBalance: number;
  cashIn: number;
  pixIn: number;
  cardIn: number;
  invoicedIn: number;
  withdrawals: number;
  closingBalance: number;
  divergenceValue: number;
  notes: string;
}

export interface DatasetSnapshot {
  clients: Client[];
  sales: Sale[];
  quotes: Quote[];
  calls: CallRecord[];
  deliveries: Delivery[];
  goals: Goal[];
  dailyHuddles: DailyHuddle[];
  cashControl: CashControl[];
}

export interface DateRange {
  start: string;
  end: string;
  label: string;
  daysCount: number;
}

export interface GlobalFilters {
  period: PeriodPreset;
  customStart: string;
  customEnd: string;
  compMode: CompMode;
  clientId: number | null;
  tier: ClientTier | 'ALL';
  status: ClientStatus | 'ALL';
  sellerName: string;
  channel: SalesChannel | 'ALL';
  campaignTag: string;
  courierName: string;
  onlyCrossSell: TriStateFilter;
  onlyDelayedDeliveries: TriStateFilter;
  onlyWhatsappOutOfSla: TriStateFilter;
}

export interface DeltaMetric {
  current: number;
  previous: number;
  diff: number;
  pct: number | null;
}

export interface PriorityClientSuggestion {
  client: Client;
  reason: string;
  urgencyScore: number;
  daysSinceLastSale: number | null;
  calledToday: boolean;
}

export interface RevenueSeriesPoint {
  label: string;
  key: string;
  current: number;
  previous: number;
  goal: number;
}

export interface ClientRankingItem {
  clientId: number;
  name: string;
  tier: ClientTier;
  status: ClientStatus;
  region: string;
  currentRevenue: number;
  previousRevenue: number;
  diff: number;
  pct: number | null;
  monthlyGoal: number;
}

export interface LossReasonItem {
  reason: LossReason;
  label: string;
  count: number;
  value: number;
}

export interface ChannelMixItem {
  channel: SalesChannel;
  label: string;
  count: number;
  value: number;
}

export interface SellerPerformanceItem {
  sellerName: string;
  revenue: number;
  goal: number;
  salesCount: number;
  ticketAvg: number;
  quotesCount: number;
  quotesWon: number;
  conversionPct: number;
  crossSellPct: number;
  crossSellValue: number;
}

export interface CourierPerformanceItem {
  courierName: string;
  totalDeliveries: number;
  onTimeCount: number;
  delayedCount: number;
  onTimePct: number;
  avgMinutes: number;
  firstTimeCorrectPct: number;
}

export interface DashboardMetrics {
  range: DateRange;
  compRange: DateRange | null;
  goalTargets: {
    storePeriodGoal: number;
    storeDailyGoal: number;
    storeMonthlyGoal: number;
    conversionGoalPct: number;
    crossSellGoalPct: number;
    callsDailyGoal: number;
    maxWhatsappSlaMin: number;
    maxDeliverySlaMin: number;
  };
  revenue: {
    total: number;
    salesCount: number;
    ticketAvg: number;
    monthToDate: number;
    monthProjection: number;
    todayRevenue: number;
    periodProgressPct: number;
    monthProgressPct: number;
    delta: DeltaMetric | null;
  };
  quotes: {
    total: number;
    openCount: number;
    wonCount: number;
    lostCount: number;
    conversionPct: number;
    lostValue: number;
    deltaConversion: DeltaMetric | null;
    lossBreakdown: LossReasonItem[];
  };
  crossSell: {
    count: number;
    pct: number;
    value: number;
    deltaPct: DeltaMetric | null;
  };
  routine1010: {
    callsToday: number;
    goalToday: number;
    progressPct: number;
    prioritySuggestions: PriorityClientSuggestion[];
  };
  whatsappSla: {
    quotesMeasured: number;
    avgMinutes: number;
    withinSlaCount: number;
    outOfSlaCount: number;
    withinSlaPct: number;
    deltaAvgMin: DeltaMetric | null;
  };
  deliverySla: {
    total: number;
    onTimeCount: number;
    delayedCount: number;
    onTimePct: number;
    avgMinutes: number;
    firstTimeCorrectCount: number;
    firstTimeCorrectPct: number;
    deltaOnTimePct: DeltaMetric | null;
  };
  revenueSeries: RevenueSeriesPoint[];
  topClients: ClientRankingItem[];
  racNegativeComps: ClientRankingItem[];
  channelMix: ChannelMixItem[];
  sellerPerformance: SellerPerformanceItem[];
  courierPerformance: CourierPerformanceItem[];
  filteredSales: Sale[];
  filteredQuotes: Quote[];
  filteredCalls: CallRecord[];
  filteredDeliveries: Delivery[];
}

export interface ClientXRayMetrics {
  client: Client;
  todayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
  prevMonthRevenue: number;
  monthDelta: DeltaMetric;
  ticketAvg: number;
  goalProgressPct: number;
  totalOrdersMonth: number;
  dailySeries: Array<{ label: string; value: number }>;
  monthlySeries: Array<{ label: string; value: number }>;
  crossSellPct: number;
  crossSellValue: number;
  avgWhatsappMinutes: number;
  whatsappQuotesCount: number;
  whatsappWithinSlaPct: number;
  openQuotes: Quote[];
  wonQuotes: Quote[];
  lostQuotes: Quote[];
  callsHistory: CallRecord[];
  deliveriesHistory: Delivery[];
  delayedDeliveriesCount: number;
  wrongPartCount: number;
  salesHistory: Sale[];
}

export interface DailyHuddleAutoSummary {
  date: string;
  revenueSoFar: number;
  dailyGoal: number;
  gapToGoal: number;
  openQuotesCount: number;
  openQuotesValue: number;
  delayedDeliveriesCount: number;
  callsToday: number;
  callsGoal: number;
  priorityClientsPending: string[];
  shareText: string;
}

export interface BackupPayload {
  app: 'AZ-COMMAND';
  version: 1;
  exportedAt: string;
  data: DatasetSnapshot;
}
