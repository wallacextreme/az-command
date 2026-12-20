import {
  addDays,
  addMonths,
  diffDaysInclusive,
  eachDateInRange,
  endOfMonth,
  getDaysInMonth,
  getMonthShortLabel,
  getYearMonth,
  isInDateRange,
  isoToLocalDateStr,
  resolveComparisonRange,
  resolveDateRange,
  startOfMonth,
  toLocalDateStr,
} from './dates';
import {
  CHANNEL_LABELS,
  LOSS_REASON_LABELS,
  formatCurrency,
  formatDateBr,
} from './format';
import type {
  CallRecord,
  ChannelMixItem,
  Client,
  ClientRankingItem,
  ClientXRayMetrics,
  CourierPerformanceItem,
  DailyHuddleAutoSummary,
  DashboardMetrics,
  DatasetSnapshot,
  DateRange,
  Delivery,
  DeltaMetric,
  GlobalFilters,
  Goal,
  LossReason,
  LossReasonItem,
  PriorityClientSuggestion,
  Quote,
  RevenueSeriesPoint,
  Sale,
  SalesChannel,
  SellerPerformanceItem,
} from './types';

export function computeDelta(current: number, previous: number): DeltaMetric {
  const diff = current - previous;
  const pct = previous === 0 ? (current === 0 ? 0 : null) : (diff / Math.abs(previous)) * 100;
  return { current, previous, diff, pct };
}

function getStoreGoalForPeriod(goals: Goal[], yearMonth: string): Goal {
  const exact = goals.find((g) => g.scope === 'LOJA' && g.period === yearMonth);
  if (exact) return exact;
  const anyStore = [...goals]
    .filter((g) => g.scope === 'LOJA')
    .sort((a, b) => b.period.localeCompare(a.period))[0];
  if (anyStore) return anyStore;
  return {
    period: yearMonth,
    scope: 'LOJA',
    targetName: 'Loja',
    revenueGoal: 120000,
    conversionGoalPct: 55,
    crossSellGoalPct: 35,
    callsDailyGoal: 10,
    maxWhatsappSlaMin: 5,
    maxDeliverySlaMin: 45,
  };
}

export function getActiveMaxWhatsappSla(dataset: DatasetSnapshot, now: Date = new Date()): number {
  return getStoreGoalForPeriod(dataset.goals, getYearMonth(toLocalDateStr(now))).maxWhatsappSlaMin;
}

export function countActiveFilters(filters: GlobalFilters): number {
  let count = 0;
  if (filters.clientId !== null) count += 1;
  if (filters.tier !== 'ALL') count += 1;
  if (filters.status !== 'ALL') count += 1;
  if (filters.sellerName !== '') count += 1;
  if (filters.channel !== 'ALL') count += 1;
  if (filters.campaignTag !== '') count += 1;
  if (filters.courierName !== '') count += 1;
  if (filters.onlyCrossSell !== 'ALL') count += 1;
  if (filters.onlyDelayedDeliveries !== 'ALL') count += 1;
  if (filters.onlyWhatsappOutOfSla !== 'ALL') count += 1;
  return count;
}

export function getUniqueOptions(dataset: DatasetSnapshot): {
  sellers: string[];
  campaigns: string[];
  couriers: string[];
  regions: string[];
} {
  const sellerSet = new Set<string>();
  const campaignSet = new Set<string>();
  const courierSet = new Set<string>();
  const regionSet = new Set<string>();

  for (const c of dataset.clients) {
    if (c.region.trim()) regionSet.add(c.region.trim());
  }
  for (const s of dataset.sales) {
    if (s.sellerName.trim()) sellerSet.add(s.sellerName.trim());
    if (s.campaignTag.trim()) campaignSet.add(s.campaignTag.trim());
  }
  for (const q of dataset.quotes) {
    if (q.sellerName.trim()) sellerSet.add(q.sellerName.trim());
  }
  for (const g of dataset.goals) {
    if (g.scope === 'VENDEDOR' && g.targetName.trim()) sellerSet.add(g.targetName.trim());
    if (g.scope === 'CAMPANHA' && g.targetName.trim()) campaignSet.add(g.targetName.trim());
  }
  for (const d of dataset.deliveries) {
    if (d.courierName.trim()) courierSet.add(d.courierName.trim());
  }

  return {
    sellers: [...sellerSet].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    campaigns: [...campaignSet].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    couriers: [...courierSet].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    regions: [...regionSet].sort((a, b) => a.localeCompare(b, 'pt-BR')),
  };
}

interface FilteredSlice {
  clientMap: Map<number, Client>;
  allowedClientIds: Set<number>;
  sales: Sale[];
  quotes: Quote[];
  calls: CallRecord[];
  deliveries: Delivery[];
}

export function filterDatasetForRange(
  dataset: DatasetSnapshot,
  filters: GlobalFilters,
  range: DateRange,
  maxWhatsappSlaMin: number,
): FilteredSlice {
  const clientMap = new Map<number, Client>();
  const allowedClientIds = new Set<number>();

  for (const client of dataset.clients) {
    if (client.id === undefined) continue;
    clientMap.set(client.id, client);

    if (filters.clientId !== null && client.id !== filters.clientId) continue;
    if (filters.tier !== 'ALL' && client.tier !== filters.tier) continue;
    if (filters.status !== 'ALL' && client.status !== filters.status) continue;
    allowedClientIds.add(client.id);
  }

  let deliveries = dataset.deliveries.filter((d) => {
    if (!allowedClientIds.has(d.clientId)) return false;
    if (!isInDateRange(d.dispatchedAt, range)) return false;
    if (filters.courierName !== '' && d.courierName !== filters.courierName) return false;
    if (filters.onlyDelayedDeliveries === 'YES' && !d.isDelayed) return false;
    if (filters.onlyDelayedDeliveries === 'NO' && d.isDelayed) return false;
    return true;
  });

  const hasDeliveryConstraint =
    filters.courierName !== '' || filters.onlyDelayedDeliveries !== 'ALL';
  const matchedSaleIds = new Set<number>();
  if (hasDeliveryConstraint) {
    for (const d of deliveries) {
      if (d.saleId !== undefined) matchedSaleIds.add(d.saleId);
    }
  }

  let sales = dataset.sales.filter((s) => {
    if (!allowedClientIds.has(s.clientId)) return false;
    if (!isInDateRange(s.date, range)) return false;
    if (filters.sellerName !== '' && s.sellerName !== filters.sellerName) return false;
    if (filters.channel !== 'ALL' && s.channel !== filters.channel) return false;
    if (filters.campaignTag !== '' && s.campaignTag !== filters.campaignTag) return false;
    if (filters.onlyCrossSell === 'YES' && !s.hasCrossSell) return false;
    if (filters.onlyCrossSell === 'NO' && s.hasCrossSell) return false;
    if (hasDeliveryConstraint) {
      if (s.id === undefined || !matchedSaleIds.has(s.id)) return false;
    }
    return true;
  });

  // Se houver filtro de vendedor/canal/campanha/cross-sell, restringe entregas às vendas compatíveis quando vinculadas
  if (
    filters.sellerName !== '' ||
    filters.channel !== 'ALL' ||
    filters.campaignTag !== '' ||
    filters.onlyCrossSell !== 'ALL'
  ) {
    const validSaleIds = new Set<number>();
    for (const s of sales) {
      if (s.id !== undefined) validSaleIds.add(s.id);
    }
    deliveries = deliveries.filter((d) => d.saleId === undefined || validSaleIds.has(d.saleId));
  }

  const quotes = dataset.quotes.filter((q) => {
    if (!allowedClientIds.has(q.clientId)) return false;
    if (!isInDateRange(q.date, range)) return false;
    if (filters.sellerName !== '' && q.sellerName !== filters.sellerName) return false;
    if (filters.channel !== 'ALL' && q.channel !== filters.channel) return false;
    if (filters.onlyWhatsappOutOfSla === 'YES') {
      if (q.channel !== 'WHATSAPP' || q.whatsappResponseMinutes <= maxWhatsappSlaMin) {
        return false;
      }
    }
    if (filters.onlyWhatsappOutOfSla === 'NO') {
      if (q.channel === 'WHATSAPP' && q.whatsappResponseMinutes > maxWhatsappSlaMin) {
        return false;
      }
    }
    return true;
  });

  const calls = dataset.calls.filter((c) => {
    if (!allowedClientIds.has(c.clientId)) return false;
    if (!isInDateRange(c.date, range)) return false;
    return true;
  });

  return { clientMap, allowedClientIds, sales, quotes, calls, deliveries };
}

function computePrioritySuggestions(
  dataset: DatasetSnapshot,
  today: string,
): PriorityClientSuggestion[] {
  const lastSaleByClient = new Map<number, string>();
  for (const s of dataset.sales) {
    const d = isoToLocalDateStr(s.date);
    if (d > today) continue;
    const prev = lastSaleByClient.get(s.clientId);
    if (!prev || d > prev) lastSaleByClient.set(s.clientId, d);
  }

  const calledTodaySet = new Set<number>();
  for (const c of dataset.calls) {
    if (isoToLocalDateStr(c.date) === today) {
      calledTodaySet.add(c.clientId);
    }
  }

  const list: PriorityClientSuggestion[] = [];
  for (const client of dataset.clients) {
    if (client.id === undefined) continue;
    const lastSale = lastSaleByClient.get(client.id);
    const daysSinceLastSale = lastSale ? Math.max(0, diffDaysInclusive(lastSale, today) - 1) : null;
    const calledToday = calledTodaySet.has(client.id);

    let score = 0;
    let reason = 'Manutenção de giro B2B';

    if (client.status === 'RAC_INATIVO') {
      score += 100;
      reason = 'Inativo RAC — recuperar conta';
    } else if (client.status === 'EM_QUEDA') {
      score += 80;
      reason = 'Em queda — oferecer combo/condição';
    } else if (client.status === 'PROSPECT') {
      score += 55;
      reason = 'Prospect — converter 1º pedido';
    }

    if (client.tier === 'A') {
      score += 45;
      if (client.status === 'ATIVO') reason = 'Curva A — proteger faturamento';
    } else if (client.tier === 'B') {
      score += 25;
    } else {
      score += 10;
    }

    if (daysSinceLastSale !== null) {
      score += Math.min(40, daysSinceLastSale * 2);
      if (daysSinceLastSale >= 10 && client.status === 'ATIVO') {
        reason = `Sem compra há ${daysSinceLastSale} dias`;
      }
    } else {
      score += 30;
    }

    if (calledToday) {
      score -= 1000;
    }

    list.push({
      client,
      reason,
      urgencyScore: score,
      daysSinceLastSale,
      calledToday,
    });
  }

  return list.sort((a, b) => b.urgencyScore - a.urgencyScore).slice(0, 10);
}

function computeWhatsappMetrics(
  quotes: Quote[],
  maxSlaMin: number,
): { measured: number; avgMinutes: number; withinCount: number; outCount: number; withinPct: number } {
  const waQuotes = quotes.filter((q) => q.channel === 'WHATSAPP' && q.whatsappResponseMinutes > 0);
  if (waQuotes.length === 0) {
    return { measured: 0, avgMinutes: 0, withinCount: 0, outCount: 0, withinPct: 0 };
  }
  let sum = 0;
  let within = 0;
  for (const q of waQuotes) {
    sum += q.whatsappResponseMinutes;
    if (q.whatsappResponseMinutes <= maxSlaMin) within += 1;
  }
  return {
    measured: waQuotes.length,
    avgMinutes: sum / waQuotes.length,
    withinCount: within,
    outCount: waQuotes.length - within,
    withinPct: (within / waQuotes.length) * 100,
  };
}

function computeDeliveryStats(deliveries: Delivery[]): {
  total: number;
  onTimeCount: number;
  delayedCount: number;
  onTimePct: number;
  avgMinutes: number;
  firstTimeCorrectCount: number;
  firstTimeCorrectPct: number;
} {
  const total = deliveries.length;
  if (total === 0) {
    return {
      total: 0,
      onTimeCount: 0,
      delayedCount: 0,
      onTimePct: 0,
      avgMinutes: 0,
      firstTimeCorrectCount: 0,
      firstTimeCorrectPct: 0,
    };
  }
  let onTime = 0;
  let sumMin = 0;
  let correctFirst = 0;
  for (const d of deliveries) {
    if (!d.isDelayed) onTime += 1;
    sumMin += d.actualMinutes;
    if (d.correctPartFirstTime) correctFirst += 1;
  }
  return {
    total,
    onTimeCount: onTime,
    delayedCount: total - onTime,
    onTimePct: (onTime / total) * 100,
    avgMinutes: sumMin / total,
    firstTimeCorrectCount: correctFirst,
    firstTimeCorrectPct: (correctFirst / total) * 100,
  };
}

function buildRevenueSeries(
  range: DateRange,
  compRange: DateRange | null,
  currentSales: Sale[],
  compSales: Sale[],
  dailyGoal: number,
): RevenueSeriesPoint[] {
  const isDaily = range.daysCount <= 35;

  if (isDaily) {
    const currentDays = eachDateInRange(range.start, range.end);
    const compDays = compRange ? eachDateInRange(compRange.start, compRange.end) : [];

    const curMap = new Map<string, number>();
    for (const s of currentSales) {
      const k = isoToLocalDateStr(s.date);
      curMap.set(k, (curMap.get(k) ?? 0) + s.totalValue);
    }

    const compMap = new Map<string, number>();
    for (const s of compSales) {
      const k = isoToLocalDateStr(s.date);
      compMap.set(k, (compMap.get(k) ?? 0) + s.totalValue);
    }

    return currentDays.map((ymd, idx) => {
      const compKey = compDays[idx];
      const [, m, d] = ymd.split('-');
      return {
        label: `${d}/${m}`,
        key: ymd,
        current: Math.round((curMap.get(ymd) ?? 0) * 100) / 100,
        previous: compKey ? Math.round((compMap.get(compKey) ?? 0) * 100) / 100 : 0,
        goal: Math.round(dailyGoal * 100) / 100,
      };
    });
  }

  // Agrupamento mensal para Trimestre/Ano/Custom longo
  const monthKeys: string[] = [];
  let cursor = startOfMonth(range.start);
  const endYm = getYearMonth(range.end);
  let guard = 0;
  while (getYearMonth(cursor) <= endYm && guard < 24) {
    monthKeys.push(getYearMonth(cursor));
    cursor = addMonths(cursor, 1);
    guard += 1;
  }

  const curByMonth = new Map<string, number>();
  for (const s of currentSales) {
    const k = getYearMonth(isoToLocalDateStr(s.date));
    curByMonth.set(k, (curByMonth.get(k) ?? 0) + s.totalValue);
  }

  const compByMonth = new Map<string, number>();
  for (const s of compSales) {
    const k = getYearMonth(isoToLocalDateStr(s.date));
    compByMonth.set(k, (compByMonth.get(k) ?? 0) + s.totalValue);
  }

  return monthKeys.map((ym, idx) => {
    const compYm = compRange ? getYearMonth(addMonths(startOfMonth(compRange.start), idx)) : '';
    const workingDays = Math.round(getDaysInMonth(ym) * (6 / 7));
    return {
      label: getMonthShortLabel(ym),
      key: ym,
      current: Math.round((curByMonth.get(ym) ?? 0) * 100) / 100,
      previous: compYm ? Math.round((compByMonth.get(compYm) ?? 0) * 100) / 100 : 0,
      goal: Math.round(dailyGoal * workingDays * 100) / 100,
    };
  });
}

export function computeDashboardMetrics(
  dataset: DatasetSnapshot,
  filters: GlobalFilters,
  now: Date = new Date(),
): DashboardMetrics {
  const today = toLocalDateStr(now);
  const currentYm = getYearMonth(today);
  const storeGoal = getStoreGoalForPeriod(dataset.goals, currentYm);
  const range = resolveDateRange(filters.period, filters.customStart, filters.customEnd, now);
  const compRange = resolveComparisonRange(range, filters.compMode);

  // Dias úteis aproximados (seg-sáb) no mês atual
  const totalDaysInMonth = getDaysInMonth(currentYm);
  const storeMonthlyGoal = storeGoal.revenueGoal;
  const storeDailyGoal = storeMonthlyGoal / Math.max(1, Math.round(totalDaysInMonth * (6 / 7)));
  const storePeriodGoal =
    filters.period === 'PREV_MONTH'
      ? getStoreGoalForPeriod(dataset.goals, getYearMonth(range.start)).revenueGoal
      : filters.period === 'THIS_MONTH'
        ? storeMonthlyGoal
        : storeDailyGoal * Math.max(1, Math.round(range.daysCount * (range.daysCount <= 7 ? 1 : 6 / 7)));

  const current = filterDatasetForRange(dataset, filters, range, storeGoal.maxWhatsappSlaMin);
  const compSlice = compRange
    ? filterDatasetForRange(dataset, filters, compRange, storeGoal.maxWhatsappSlaMin)
    : null;

  // Faturamento do período
  const totalRevenue = current.sales.reduce((acc, s) => acc + s.totalValue, 0);
  const salesCount = current.sales.length;
  const ticketAvg = salesCount > 0 ? totalRevenue / salesCount : 0;

  // Mês atual acumulado + projeção linear
  const mtdRange: DateRange = {
    start: startOfMonth(today),
    end: today,
    label: 'MTD',
    daysCount: diffDaysInclusive(startOfMonth(today), today),
  };
  const mtdSales = dataset.sales.filter(
    (s) => current.allowedClientIds.has(s.clientId) && isInDateRange(s.date, mtdRange),
  );
  const monthToDate = mtdSales.reduce((acc, s) => acc + s.totalValue, 0);
  const dayOfMonth = now.getDate();
  const monthProjection = dayOfMonth > 0 ? (monthToDate / dayOfMonth) * totalDaysInMonth : 0;
  const todayRevenue = dataset.sales
    .filter((s) => current.allowedClientIds.has(s.clientId) && isoToLocalDateStr(s.date) === today)
    .reduce((acc, s) => acc + s.totalValue, 0);

  const compRevenue = compSlice ? compSlice.sales.reduce((acc, s) => acc + s.totalValue, 0) : 0;

  // Orçamentos & Conversão
  const totalQuotes = current.quotes.length;
  const openCount = current.quotes.filter((q) => q.status === 'ABERTO').length;
  const wonCount = current.quotes.filter((q) => q.status === 'FECHADO').length;
  const lostQuotes = current.quotes.filter((q) => q.status === 'PERDIDO');
  const lostCount = lostQuotes.length;
  const conversionPct = totalQuotes > 0 ? (wonCount / totalQuotes) * 100 : 0;
  const lostValue = lostQuotes.reduce((acc, q) => acc + q.estimatedValue, 0);

  const compConversionPct =
    compSlice && compSlice.quotes.length > 0
      ? (compSlice.quotes.filter((q) => q.status === 'FECHADO').length / compSlice.quotes.length) *
        100
      : 0;

  const lossMap = new Map<LossReason, { count: number; value: number }>();
  for (const q of lostQuotes) {
    const r: LossReason = q.lossReason ?? 'OUTRO';
    const prev = lossMap.get(r) ?? { count: 0, value: 0 };
    lossMap.set(r, { count: prev.count + 1, value: prev.value + q.estimatedValue });
  }
  const lossBreakdown: LossReasonItem[] = [...lossMap.entries()]
    .map(([reason, data]) => ({
      reason,
      label: LOSS_REASON_LABELS[reason],
      count: data.count,
      value: Math.round(data.value * 100) / 100,
    }))
    .sort((a, b) => b.value - a.value);

  // Venda Agregada (Cross-Sell)
  const crossSellSales = current.sales.filter((s) => s.hasCrossSell);
  const crossSellCount = crossSellSales.length;
  const crossSellPct = salesCount > 0 ? (crossSellCount / salesCount) * 100 : 0;
  const crossSellValue = crossSellSales.reduce((acc, s) => acc + s.crossSellValue, 0);
  const compCrossSellPct =
    compSlice && compSlice.sales.length > 0
      ? (compSlice.sales.filter((s) => s.hasCrossSell).length / compSlice.sales.length) * 100
      : 0;

  // Rotina 10/10 do Dia (sempre referente a hoje para acompanhamento diário)
  const callsToday = dataset.calls.filter((c) => isoToLocalDateStr(c.date) === today).length;
  const callsGoal = storeGoal.callsDailyGoal;
  const prioritySuggestions = computePrioritySuggestions(dataset, today);

  // SLA WhatsApp
  const waStats = computeWhatsappMetrics(current.quotes, storeGoal.maxWhatsappSlaMin);
  const compWaStats = compSlice
    ? computeWhatsappMetrics(compSlice.quotes, storeGoal.maxWhatsappSlaMin)
    : null;

  // SLA Entregas
  const delStats = computeDeliveryStats(current.deliveries);
  const compDelStats = compSlice ? computeDeliveryStats(compSlice.deliveries) : null;

  // Série temporal de faturamento
  const revenueSeries = buildRevenueSeries(
    range,
    compRange,
    current.sales,
    compSlice?.sales ?? [],
    storeDailyGoal,
  );

  // Ranking Top Oficinas & Quedas RAC
  const curByClient = new Map<number, number>();
  for (const s of current.sales) {
    curByClient.set(s.clientId, (curByClient.get(s.clientId) ?? 0) + s.totalValue);
  }
  const prevCompRange =
    compRange ?? resolveComparisonRange(range, 'PREVIOUS_PERIOD')!;
  const prevCompForRac =
    compSlice ?? filterDatasetForRange(dataset, filters, prevCompRange, storeGoal.maxWhatsappSlaMin);
  const prevByClient = new Map<number, number>();
  for (const s of prevCompForRac.sales) {
    prevByClient.set(s.clientId, (prevByClient.get(s.clientId) ?? 0) + s.totalValue);
  }

  const allRanking: ClientRankingItem[] = [];
  for (const clientId of current.allowedClientIds) {
    const client = current.clientMap.get(clientId);
    if (!client) continue;
    const curVal = curByClient.get(clientId) ?? 0;
    const prevVal = prevByClient.get(clientId) ?? 0;
    const delta = computeDelta(curVal, prevVal);
    allRanking.push({
      clientId,
      name: client.name,
      tier: client.tier,
      status: client.status,
      region: client.region,
      currentRevenue: Math.round(curVal * 100) / 100,
      previousRevenue: Math.round(prevVal * 100) / 100,
      diff: Math.round(delta.diff * 100) / 100,
      pct: delta.pct,
      monthlyGoal: client.monthlyGoal,
    });
  }

  const topClients = [...allRanking]
    .filter((i) => i.currentRevenue > 0)
    .sort((a, b) => b.currentRevenue - a.currentRevenue)
    .slice(0, 8);

  const racNegativeComps = [...allRanking]
    .filter((i) => i.diff < 0)
    .sort((a, b) => a.diff - b.diff)
    .slice(0, 8);

  // Mix por Canal
  const channelMap = new Map<SalesChannel, { count: number; value: number }>();
  for (const s of current.sales) {
    const prev = channelMap.get(s.channel) ?? { count: 0, value: 0 };
    channelMap.set(s.channel, { count: prev.count + 1, value: prev.value + s.totalValue });
  }
  const channelMix: ChannelMixItem[] = [...channelMap.entries()]
    .map(([channel, data]) => ({
      channel,
      label: CHANNEL_LABELS[channel],
      count: data.count,
      value: Math.round(data.value * 100) / 100,
    }))
    .sort((a, b) => b.value - a.value);

  // Desempenho por Vendedor
  const sellerNames = new Set<string>();
  for (const s of current.sales) sellerNames.add(s.sellerName);
  for (const q of current.quotes) sellerNames.add(q.sellerName);

  const sellerPerformance: SellerPerformanceItem[] = [...sellerNames]
    .map((sellerName) => {
      const sSales = current.sales.filter((s) => s.sellerName === sellerName);
      const sQuotes = current.quotes.filter((q) => q.sellerName === sellerName);
      const rev = sSales.reduce((acc, s) => acc + s.totalValue, 0);
      const csSales = sSales.filter((s) => s.hasCrossSell);
      const qWon = sQuotes.filter((q) => q.status === 'FECHADO').length;
      const sellerGoal = dataset.goals.find(
        (g) => g.scope === 'VENDEDOR' && g.targetName === sellerName && g.period === currentYm,
      );
      return {
        sellerName,
        revenue: Math.round(rev * 100) / 100,
        goal: sellerGoal?.revenueGoal ?? Math.round(storeMonthlyGoal / 4),
        salesCount: sSales.length,
        ticketAvg: sSales.length > 0 ? rev / sSales.length : 0,
        quotesCount: sQuotes.length,
        quotesWon: qWon,
        conversionPct: sQuotes.length > 0 ? (qWon / sQuotes.length) * 100 : 0,
        crossSellPct: sSales.length > 0 ? (csSales.length / sSales.length) * 100 : 0,
        crossSellValue: csSales.reduce((acc, s) => acc + s.crossSellValue, 0),
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  // Desempenho por Motoboy
  const courierNames = new Set<string>();
  for (const d of current.deliveries) courierNames.add(d.courierName);
  const courierPerformance: CourierPerformanceItem[] = [...courierNames]
    .map((courierName) => {
      const list = current.deliveries.filter((d) => d.courierName === courierName);
      const stats = computeDeliveryStats(list);
      return {
        courierName,
        totalDeliveries: stats.total,
        onTimeCount: stats.onTimeCount,
        delayedCount: stats.delayedCount,
        onTimePct: stats.onTimePct,
        avgMinutes: stats.avgMinutes,
        firstTimeCorrectPct: stats.firstTimeCorrectPct,
      };
    })
    .sort((a, b) => b.onTimePct - a.onTimePct);

  return {
    range,
    compRange,
    goalTargets: {
      storePeriodGoal,
      storeDailyGoal,
      storeMonthlyGoal,
      conversionGoalPct: storeGoal.conversionGoalPct,
      crossSellGoalPct: storeGoal.crossSellGoalPct,
      callsDailyGoal: callsGoal,
      maxWhatsappSlaMin: storeGoal.maxWhatsappSlaMin,
      maxDeliverySlaMin: storeGoal.maxDeliverySlaMin,
    },
    revenue: {
      total: Math.round(totalRevenue * 100) / 100,
      salesCount,
      ticketAvg,
      monthToDate: Math.round(monthToDate * 100) / 100,
      monthProjection: Math.round(monthProjection * 100) / 100,
      todayRevenue: Math.round(todayRevenue * 100) / 100,
      periodProgressPct: storePeriodGoal > 0 ? (totalRevenue / storePeriodGoal) * 100 : 0,
      monthProgressPct: storeMonthlyGoal > 0 ? (monthToDate / storeMonthlyGoal) * 100 : 0,
      delta: compSlice ? computeDelta(totalRevenue, compRevenue) : null,
    },
    quotes: {
      total: totalQuotes,
      openCount,
      wonCount,
      lostCount,
      conversionPct,
      lostValue: Math.round(lostValue * 100) / 100,
      deltaConversion: compSlice ? computeDelta(conversionPct, compConversionPct) : null,
      lossBreakdown,
    },
    crossSell: {
      count: crossSellCount,
      pct: crossSellPct,
      value: Math.round(crossSellValue * 100) / 100,
      deltaPct: compSlice ? computeDelta(crossSellPct, compCrossSellPct) : null,
    },
    routine1010: {
      callsToday,
      goalToday: callsGoal,
      progressPct: callsGoal > 0 ? (callsToday / callsGoal) * 100 : 0,
      prioritySuggestions,
    },
    whatsappSla: {
      quotesMeasured: waStats.measured,
      avgMinutes: waStats.avgMinutes,
      withinSlaCount: waStats.withinCount,
      outOfSlaCount: waStats.outCount,
      withinSlaPct: waStats.withinPct,
      deltaAvgMin: compWaStats ? computeDelta(waStats.avgMinutes, compWaStats.avgMinutes) : null,
    },
    deliverySla: {
      total: delStats.total,
      onTimeCount: delStats.onTimeCount,
      delayedCount: delStats.delayedCount,
      onTimePct: delStats.onTimePct,
      avgMinutes: delStats.avgMinutes,
      firstTimeCorrectCount: delStats.firstTimeCorrectCount,
      firstTimeCorrectPct: delStats.firstTimeCorrectPct,
      deltaOnTimePct: compDelStats ? computeDelta(delStats.onTimePct, compDelStats.onTimePct) : null,
    },
    revenueSeries,
    topClients,
    racNegativeComps,
    channelMix,
    sellerPerformance,
    courierPerformance,
    filteredSales: [...current.sales].sort((a, b) => b.date.localeCompare(a.date)),
    filteredQuotes: [...current.quotes].sort((a, b) => b.date.localeCompare(a.date)),
    filteredCalls: [...current.calls].sort((a, b) => b.date.localeCompare(a.date)),
    filteredDeliveries: [...current.deliveries].sort((a, b) =>
      b.dispatchedAt.localeCompare(a.dispatchedAt),
    ),
  };
}

export function computeClientXRay(
  client: Client,
  dataset: DatasetSnapshot,
  now: Date = new Date(),
  maxWhatsappSlaMin: number = 5,
): ClientXRayMetrics {
  const today = toLocalDateStr(now);
  const weekStart = addDays(today, -6);
  const monthStart = startOfMonth(today);
  const prevMonthRef = addMonths(monthStart, -1);
  const prevMonthStart = startOfMonth(prevMonthRef);
  const prevMonthEnd = endOfMonth(prevMonthRef);

  const clientId = client.id ?? -1;
  const salesHistory = dataset.sales
    .filter((s) => s.clientId === clientId)
    .sort((a, b) => b.date.localeCompare(a.date));
  const quotesHistory = dataset.quotes
    .filter((q) => q.clientId === clientId)
    .sort((a, b) => b.date.localeCompare(a.date));
  const callsHistory = dataset.calls
    .filter((c) => c.clientId === clientId)
    .sort((a, b) => b.date.localeCompare(a.date));
  const deliveriesHistory = dataset.deliveries
    .filter((d) => d.clientId === clientId)
    .sort((a, b) => b.dispatchedAt.localeCompare(a.dispatchedAt));

  let todayRevenue = 0;
  let weekRevenue = 0;
  let monthRevenue = 0;
  let prevMonthRevenue = 0;
  let monthOrders = 0;
  let crossSellCount = 0;
  let crossSellValue = 0;
  let totalAllSales = 0;

  for (const s of salesHistory) {
    const d = isoToLocalDateStr(s.date);
    totalAllSales += s.totalValue;
    if (d === today) todayRevenue += s.totalValue;
    if (d >= weekStart && d <= today) weekRevenue += s.totalValue;
    if (d >= monthStart && d <= today) {
      monthRevenue += s.totalValue;
      monthOrders += 1;
    }
    if (d >= prevMonthStart && d <= prevMonthEnd) {
      prevMonthRevenue += s.totalValue;
    }
    if (s.hasCrossSell) {
      crossSellCount += 1;
      crossSellValue += s.crossSellValue;
    }
  }

  const monthDelta = computeDelta(monthRevenue, prevMonthRevenue);
  const ticketAvg = salesHistory.length > 0 ? totalAllSales / salesHistory.length : 0;
  const goalProgressPct = client.monthlyGoal > 0 ? (monthRevenue / client.monthlyGoal) * 100 : 0;

  // Evolução diária (últimos 30 dias)
  const dayStart = addDays(today, -29);
  const days = eachDateInRange(dayStart, today);
  const dayMap = new Map<string, number>();
  for (const s of salesHistory) {
    const k = isoToLocalDateStr(s.date);
    if (k >= dayStart && k <= today) {
      dayMap.set(k, (dayMap.get(k) ?? 0) + s.totalValue);
    }
  }
  const dailySeries = days.map((ymd) => {
    const [, m, d] = ymd.split('-');
    return {
      label: `${d}/${m}`,
      value: Math.round((dayMap.get(ymd) ?? 0) * 100) / 100,
    };
  });

  // Evolução mensal (últimos 6 meses)
  const monthMap = new Map<string, number>();
  for (const s of salesHistory) {
    const ym = getYearMonth(isoToLocalDateStr(s.date));
    monthMap.set(ym, (monthMap.get(ym) ?? 0) + s.totalValue);
  }
  const monthlySeries: Array<{ label: string; value: number }> = [];
  for (let i = 5; i >= 0; i -= 1) {
    const ym = getYearMonth(addMonths(today, -i));
    monthlySeries.push({
      label: getMonthShortLabel(ym),
      value: Math.round((monthMap.get(ym) ?? 0) * 100) / 100,
    });
  }

  const waStats = computeWhatsappMetrics(quotesHistory, maxWhatsappSlaMin);
  const delayedDeliveriesCount = deliveriesHistory.filter((d) => d.isDelayed).length;
  const wrongPartCount = deliveriesHistory.filter((d) => !d.correctPartFirstTime).length;

  return {
    client,
    todayRevenue: Math.round(todayRevenue * 100) / 100,
    weekRevenue: Math.round(weekRevenue * 100) / 100,
    monthRevenue: Math.round(monthRevenue * 100) / 100,
    prevMonthRevenue: Math.round(prevMonthRevenue * 100) / 100,
    monthDelta,
    ticketAvg,
    goalProgressPct,
    totalOrdersMonth: monthOrders,
    dailySeries,
    monthlySeries,
    crossSellPct: salesHistory.length > 0 ? (crossSellCount / salesHistory.length) * 100 : 0,
    crossSellValue: Math.round(crossSellValue * 100) / 100,
    avgWhatsappMinutes: waStats.avgMinutes,
    whatsappQuotesCount: waStats.measured,
    whatsappWithinSlaPct: waStats.withinPct,
    openQuotes: quotesHistory.filter((q) => q.status === 'ABERTO'),
    wonQuotes: quotesHistory.filter((q) => q.status === 'FECHADO'),
    lostQuotes: quotesHistory.filter((q) => q.status === 'PERDIDO'),
    callsHistory,
    deliveriesHistory,
    delayedDeliveriesCount,
    wrongPartCount,
    salesHistory,
  };
}

export function computeDailyHuddleSummary(
  dataset: DatasetSnapshot,
  now: Date = new Date(),
): DailyHuddleAutoSummary {
  const today = toLocalDateStr(now);
  const currentYm = getYearMonth(today);
  const storeGoal = getStoreGoalForPeriod(dataset.goals, currentYm);
  const workingDays = Math.max(1, Math.round(getDaysInMonth(currentYm) * (6 / 7)));
  const dailyGoal = Math.round((storeGoal.revenueGoal / workingDays) * 100) / 100;

  const revenueSoFar = dataset.sales
    .filter((s) => isoToLocalDateStr(s.date) === today)
    .reduce((acc, s) => acc + s.totalValue, 0);
  const gapToGoal = Math.max(0, Math.round((dailyGoal - revenueSoFar) * 100) / 100);

  const openQuotes = dataset.quotes.filter((q) => q.status === 'ABERTO');
  const openQuotesValue = openQuotes.reduce((acc, q) => acc + q.estimatedValue, 0);

  const delayedDeliveriesCount = dataset.deliveries.filter(
    (d) => isoToLocalDateStr(d.dispatchedAt) === today && d.isDelayed,
  ).length;

  const callsToday = dataset.calls.filter((c) => isoToLocalDateStr(c.date) === today).length;
  const callsGoal = storeGoal.callsDailyGoal;
  const suggestions = computePrioritySuggestions(dataset, today)
    .filter((s) => !s.calledToday)
    .slice(0, 5)
    .map((s) => s.client.name);

  const remainingCalls = Math.max(0, callsGoal - callsToday);
  const lines = [
    `*AZ-COMMAND | Alinhamento Diário (${formatDateBr(today)})*`,
    `• Faturamento até agora: ${formatCurrency(revenueSoFar)}`,
    `• Meta do dia: ${formatCurrency(dailyGoal)} | Falta: ${formatCurrency(gapToGoal)}`,
    `• Orçamentos abertos: ${openQuotes.length} (${formatCurrency(openQuotesValue)})`,
    `• Entregas atrasadas hoje: ${delayedDeliveriesCount}`,
    `• Rotina 10/10: ${callsToday}/${callsGoal} ligações (${remainingCalls} pendentes)`,
    suggestions.length > 0
      ? `• Oficinas prioritárias: ${suggestions.join(', ')}`
      : '• Oficinas prioritárias: Todas acionadas!',
  ];

  return {
    date: today,
    revenueSoFar: Math.round(revenueSoFar * 100) / 100,
    dailyGoal,
    gapToGoal,
    openQuotesCount: openQuotes.length,
    openQuotesValue: Math.round(openQuotesValue * 100) / 100,
    delayedDeliveriesCount,
    callsToday,
    callsGoal,
    priorityClientsPending: suggestions,
    shareText: lines.join('\n'),
  };
}
