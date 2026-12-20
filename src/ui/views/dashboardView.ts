import {
  renderChannelMixDoughnut,
  renderHorizontalClientChart,
  renderLossReasonsDoughnut,
  renderRevenueComparisonChart,
  renderSellerPerformanceChart,
} from '../../components/charts';
import { bindFilterBar, renderFilterBar } from '../../components/filterBar';
import { icon } from '../../components/icons';
import {
  renderDeltaBadge,
  renderEmptyState,
  renderProgressBar,
  renderStatusBadge,
  renderTierBadge,
} from '../../components/uiHelpers';
import { computeDashboardMetrics } from '../../core/analytics';
import {
  escapeHtml,
  formatCurrency,
  formatMinutes,
  formatPercent,
} from '../../core/format';
import { getState, navigate, openQuickAction } from '../../core/store';

export function renderDashboardView(): string {
  const { dataset, filters } = getState();
  const m = computeDashboardMetrics(dataset, filters);

  const hasData = dataset.clients.length > 0 || dataset.sales.length > 0;
  const revTone =
    m.revenue.periodProgressPct >= 100
      ? 'ok'
      : m.revenue.periodProgressPct >= 75
        ? 'orange'
        : 'danger';
  const convTone =
    m.quotes.conversionPct >= m.goalTargets.conversionGoalPct
      ? 'ok'
      : m.quotes.conversionPct >= m.goalTargets.conversionGoalPct * 0.8
        ? 'warn'
        : 'danger';
  const csTone =
    m.crossSell.pct >= m.goalTargets.crossSellGoalPct
      ? 'ok'
      : m.crossSell.pct >= m.goalTargets.crossSellGoalPct * 0.75
        ? 'warn'
        : 'danger';
  const callsTone =
    m.routine1010.progressPct >= 100
      ? 'ok'
      : m.routine1010.progressPct >= 60
        ? 'orange'
        : 'danger';
  const waTone =
    m.whatsappSla.quotesMeasured === 0
      ? 'orange'
      : m.whatsappSla.avgMinutes <= m.goalTargets.maxWhatsappSlaMin
        ? 'ok'
        : m.whatsappSla.avgMinutes <= m.goalTargets.maxWhatsappSlaMin * 1.4
          ? 'warn'
          : 'danger';
  const delTone =
    m.deliverySla.total === 0
      ? 'orange'
      : m.deliverySla.onTimePct >= 90
        ? 'ok'
        : m.deliverySla.onTimePct >= 75
          ? 'warn'
          : 'danger';

  const topLostReason = m.quotes.lossBreakdown[0];

  return `
    <div class="space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Painel Executivo
          </h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)]">
            ${escapeHtml(m.range.label)}${m.compRange ? ` • ${escapeHtml(m.compRange.label)}` : ''}
          </p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" data-go-huddle class="btn-secondary text-xs sm:text-sm">
            ${icon('huddle', 'w-4 h-4 text-orange-500')}
            <span>Alinhamento</span>
          </button>
          <button type="button" data-quick-call class="btn-primary text-xs sm:text-sm">
            ${icon('phone', 'w-4 h-4')}
            <span>10/10 (${m.routine1010.callsToday}/${m.routine1010.goalToday})</span>
          </button>
        </div>
      </div>

      ${renderFilterBar()}

      ${
        !hasData
          ? renderEmptyState(
              'Base de dados vazia',
              'Você limpou os registros. Cadastre uma oficina ou carregue dados de demonstração em Metas & Backup.',
              `<button type="button" data-go-settings class="btn-primary">${icon('settings', 'w-4 h-4')} Ir para Metas & Backup</button>`,
            )
          : `
      <!-- Grid de 6 KPIs Executivos -->
      <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4" aria-label="Indicadores principais">
        <!-- 1. Faturamento vs Meta -->
        <article class="card-surface p-4 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Faturamento vs Meta</p>
              <p class="text-2xl font-extrabold tabular-nums mt-0.5 text-[var(--text-primary)]">${formatCurrency(m.revenue.total)}</p>
            </div>
            <span class="p-2 rounded-lg bg-orange-500/15 text-orange-500">${icon('trendUp', 'w-5 h-5')}</span>
          </div>
          <div class="space-y-1.5">
            ${renderProgressBar(m.revenue.periodProgressPct, revTone)}
            <div class="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums">
              <span>Meta: <strong class="text-[var(--text-primary)]">${formatCurrency(m.goalTargets.storePeriodGoal)}</strong></span>
              <span class="font-bold text-[var(--text-primary)]">${formatPercent(m.revenue.periodProgressPct)}</span>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
              <span>Hoje: <strong class="text-[var(--text-primary)] tabular-nums">${formatCurrency(m.revenue.todayRevenue)}</strong></span>
              <span>Proj. Mês: <strong class="text-[var(--text-primary)] tabular-nums">${formatCurrency(m.revenue.monthProjection)}</strong></span>
            </div>
            ${m.revenue.delta ? `<div class="pt-0.5">${renderDeltaBadge(m.revenue.delta, { unit: 'currency' })}</div>` : ''}
          </div>
        </article>

        <!-- 2. Conversão de Orçamentos -->
        <article class="card-surface p-4 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Conversão Orçamentos</p>
              <p class="text-2xl font-extrabold tabular-nums mt-0.5">${formatPercent(m.quotes.conversionPct)}</p>
            </div>
            <span class="p-2 rounded-lg bg-sky-500/15 text-sky-500">${icon('target', 'w-5 h-5')}</span>
          </div>
          <div class="space-y-1.5">
            ${renderProgressBar((m.quotes.conversionPct / Math.max(1, m.goalTargets.conversionGoalPct)) * 100, convTone)}
            <div class="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums">
              <span>${m.quotes.wonCount}/${m.quotes.total} fechados • ${m.quotes.openCount} abertos</span>
              <span>Meta ${formatPercent(m.goalTargets.conversionGoalPct, 0)}</span>
            </div>
            <div class="pt-1 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
              Perdido: <strong class="text-red-600 dark:text-red-400 tabular-nums">${formatCurrency(m.quotes.lostValue)}</strong>
              ${topLostReason ? ` • Maior: <strong>${escapeHtml(topLostReason.label)}</strong>` : ''}
            </div>
            ${m.quotes.deltaConversion ? `<div class="pt-0.5">${renderDeltaBadge(m.quotes.deltaConversion, { unit: 'pp' })}</div>` : ''}
          </div>
        </article>

        <!-- 3. Venda Agregada / Cross-Sell -->
        <article class="card-surface p-4 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Venda Agregada (Cross-Sell)</p>
              <p class="text-2xl font-extrabold tabular-nums mt-0.5">${formatPercent(m.crossSell.pct)}</p>
            </div>
            <span class="p-2 rounded-lg bg-emerald-500/15 text-emerald-500">${icon('cart', 'w-5 h-5')}</span>
          </div>
          <div class="space-y-1.5">
            ${renderProgressBar((m.crossSell.pct / Math.max(1, m.goalTargets.crossSellGoalPct)) * 100, csTone)}
            <div class="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums">
              <span>${m.crossSell.count}/${m.revenue.salesCount} pedidos com item extra</span>
              <span>Meta ${formatPercent(m.goalTargets.crossSellGoalPct, 0)}</span>
            </div>
            <div class="pt-1 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
              Receita incremental: <strong class="text-emerald-600 dark:text-emerald-400 tabular-nums">${formatCurrency(m.crossSell.value)}</strong>
            </div>
            ${m.crossSell.deltaPct ? `<div class="pt-0.5">${renderDeltaBadge(m.crossSell.deltaPct, { unit: 'pp' })}</div>` : ''}
          </div>
        </article>

        <!-- 4. Rotina 10/10 do Dia -->
        <article class="card-surface p-4 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Rotina 10/10 do Dia</p>
              <p class="text-2xl font-extrabold tabular-nums mt-0.5">${m.routine1010.callsToday} / ${m.routine1010.goalToday}</p>
            </div>
            <span class="p-2 rounded-lg bg-amber-500/15 text-amber-500">${icon('phone', 'w-5 h-5')}</span>
          </div>
          <div class="space-y-1.5">
            ${renderProgressBar(m.routine1010.progressPct, callsTone)}
            <div class="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>${Math.max(0, m.routine1010.goalToday - m.routine1010.callsToday)} ligações restantes hoje</span>
              <span class="font-bold text-[var(--text-primary)]">${formatPercent(m.routine1010.progressPct, 0)}</span>
            </div>
            <div class="pt-1 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
              <span class="text-[11px] text-[var(--text-muted)] truncate">
                Próx.: <strong class="text-[var(--text-primary)]">${escapeHtml(m.routine1010.prioritySuggestions.find((s) => !s.calledToday)?.client.name ?? 'Lista concluída!')}</strong>
              </span>
              <button type="button" data-go-calls class="text-[11px] font-bold text-orange-500 hover:underline shrink-0 cursor-pointer">Ver lista</button>
            </div>
          </div>
        </article>

        <!-- 5. SLA WhatsApp -->
        <article class="card-surface p-4 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">SLA WhatsApp</p>
              <p class="text-2xl font-extrabold tabular-nums mt-0.5">${m.whatsappSla.quotesMeasured > 0 ? formatMinutes(m.whatsappSla.avgMinutes) : '-'}</p>
            </div>
            <span class="p-2 rounded-lg bg-emerald-500/15 text-emerald-500">${icon('whatsapp', 'w-5 h-5')}</span>
          </div>
          <div class="space-y-1.5">
            ${renderProgressBar(m.whatsappSla.withinSlaPct, waTone)}
            <div class="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums">
              <span>${formatPercent(m.whatsappSla.withinSlaPct, 0)} dentro da meta</span>
              <span>Alvo ≤ ${m.goalTargets.maxWhatsappSlaMin} min</span>
            </div>
            <div class="pt-1 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
              Fora do SLA: <strong class="${m.whatsappSla.outOfSlaCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}">${m.whatsappSla.outOfSlaCount}</strong> de ${m.whatsappSla.quotesMeasured} orç.
            </div>
            ${m.whatsappSla.deltaAvgMin ? `<div class="pt-0.5">${renderDeltaBadge(m.whatsappSla.deltaAvgMin, { unit: 'min', invertGood: true })}</div>` : ''}
          </div>
        </article>

        <!-- 6. SLA Entregas / Motoboys -->
        <article class="card-surface p-4 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">SLA Entregas</p>
              <p class="text-2xl font-extrabold tabular-nums mt-0.5">${m.deliverySla.total > 0 ? formatPercent(m.deliverySla.onTimePct) : '-'}</p>
            </div>
            <span class="p-2 rounded-lg bg-orange-500/15 text-orange-500">${icon('bike', 'w-5 h-5')}</span>
          </div>
          <div class="space-y-1.5">
            ${renderProgressBar(m.deliverySla.onTimePct, delTone)}
            <div class="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums">
              <span>Tempo médio: <strong class="text-[var(--text-primary)]">${formatMinutes(m.deliverySla.avgMinutes)}</strong></span>
              <span>${m.deliverySla.delayedCount} atrasadas</span>
            </div>
            <div class="pt-1 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
              Peça certa 1ª vez: <strong class="text-[var(--text-primary)] tabular-nums">${formatPercent(m.deliverySla.firstTimeCorrectPct)}</strong>
            </div>
            ${m.deliverySla.deltaOnTimePct ? `<div class="pt-0.5">${renderDeltaBadge(m.deliverySla.deltaOnTimePct, { unit: 'pp' })}</div>` : ''}
          </div>
        </article>
      </section>

      <!-- Gráfico Principal: Faturamento vs Meta vs Comps -->
      <section class="card-surface p-4 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold text-[var(--text-primary)]">Faturamento vs Meta${m.compRange ? ' vs Período Anterior' : ''}</h2>
            <p class="text-xs text-[var(--text-muted)]">Ticket médio do período: <strong class="text-[var(--text-primary)] tabular-nums">${formatCurrency(m.revenue.ticketAvg)}</strong> • ${m.revenue.salesCount} pedidos</p>
          </div>
        </div>
        <div class="chart-box">
          <canvas id="chart-revenue-comp" aria-label="Gráfico de faturamento vs meta"></canvas>
        </div>
      </section>

      <!-- Rankings: Top Oficinas & Alertas RAC -->
      <section class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="card-surface p-4 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-bold text-[var(--text-primary)]">Top Oficinas por Faturamento</h2>
              <p class="text-xs text-[var(--text-muted)]">Clique em uma barra ou nome para abrir o Raio-X</p>
            </div>
            ${icon('trendUp', 'w-5 h-5 text-emerald-500')}
          </div>
          ${
            m.topClients.length > 0
              ? `
            <div class="chart-box"><canvas id="chart-top-clients"></canvas></div>
            <div class="divide-y divide-[var(--border-subtle)] max-h-56 overflow-y-auto">
              ${m.topClients
                .slice(0, 5)
                .map(
                  (c) => `
                <button type="button" data-open-xray="${c.clientId}" class="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-elevated)] px-2 rounded-md cursor-pointer">
                  <div class="flex items-center gap-2 min-w-0">
                    ${renderTierBadge(c.tier)}
                    <span class="text-sm font-semibold truncate">${escapeHtml(c.name)}</span>
                  </div>
                  <span class="text-sm font-bold tabular-nums shrink-0">${formatCurrency(c.currentRevenue)}</span>
                </button>
              `,
                )
                .join('')}
            </div>
          `
              : `<p class="text-sm text-[var(--text-muted)] py-6 text-center">Sem vendas no período filtrado.</p>`
          }
        </div>

        <div class="card-surface p-4 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-bold text-[var(--text-primary)]">Alerta RAC — Maiores Quedas</h2>
              <p class="text-xs text-[var(--text-muted)]">Oficinas com comp negativo no período</p>
            </div>
            ${icon('alert', 'w-5 h-5 text-red-500')}
          </div>
          ${
            m.racNegativeComps.length > 0
              ? `
            <div class="chart-box"><canvas id="chart-rac-clients"></canvas></div>
            <div class="divide-y divide-[var(--border-subtle)] max-h-56 overflow-y-auto">
              ${m.racNegativeComps
                .slice(0, 5)
                .map(
                  (c) => `
                <button type="button" data-open-xray="${c.clientId}" class="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-elevated)] px-2 rounded-md cursor-pointer">
                  <div class="flex items-center gap-2 min-w-0">
                    ${renderTierBadge(c.tier)}
                    <div class="min-w-0">
                      <p class="text-sm font-semibold truncate">${escapeHtml(c.name)}</p>
                      <div class="mt-0.5">${renderStatusBadge(c.status)}</div>
                    </div>
                  </div>
                  <span class="text-sm font-bold tabular-nums text-red-600 dark:text-red-400 shrink-0">${formatCurrency(c.diff)}</span>
                </button>
              `,
                )
                .join('')}
            </div>
          `
              : `<p class="text-sm text-emerald-600 dark:text-emerald-400 py-6 text-center font-medium">Nenhuma oficina com queda relevante neste filtro.</p>`
          }
        </div>
      </section>

      <!-- Roscas: Motivos de Perda + Mix por Canal -->
      <section class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="card-surface p-4 space-y-2">
          <h2 class="text-base font-bold text-[var(--text-primary)]">Motivos de Perda de Orçamento</h2>
          <p class="text-xs text-[var(--text-muted)]">Distribuição por valor perdido (${formatCurrency(m.quotes.lostValue)})</p>
          ${
            m.quotes.lossBreakdown.length > 0
              ? `<div class="chart-box"><canvas id="chart-loss-reasons"></canvas></div>`
              : `<p class="text-sm text-[var(--text-muted)] py-10 text-center">Nenhum orçamento perdido no filtro.</p>`
          }
        </div>
        <div class="card-surface p-4 space-y-2">
          <h2 class="text-base font-bold text-[var(--text-primary)]">Mix de Vendas por Canal</h2>
          <p class="text-xs text-[var(--text-muted)]">Participação no faturamento realizado</p>
          ${
            m.channelMix.length > 0
              ? `<div class="chart-box"><canvas id="chart-channel-mix"></canvas></div>`
              : `<p class="text-sm text-[var(--text-muted)] py-10 text-center">Sem vendas no filtro.</p>`
          }
        </div>
      </section>

      <!-- Desempenho por Vendedor -->
      <section class="card-surface p-4 space-y-4">
        <div>
          <h2 class="text-base font-bold text-[var(--text-primary)]">Desempenho por Vendedor</h2>
          <p class="text-xs text-[var(--text-muted)]">Comparativo de faturamento, conversão e venda agregada</p>
        </div>
        ${
          m.sellerPerformance.length > 0
            ? `
          <div class="chart-box"><canvas id="chart-seller-perf"></canvas></div>
          <!-- Cards mobile -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 md:hidden">
            ${m.sellerPerformance
              .map(
                (s) => `
              <div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="font-bold text-sm">${escapeHtml(s.sellerName)}</span>
                  <span class="text-sm font-extrabold tabular-nums text-orange-500">${formatCurrency(s.revenue)}</span>
                </div>
                <div class="grid grid-cols-3 gap-1 text-[11px] text-[var(--text-muted)] tabular-nums">
                  <div>Conv.: <strong class="text-[var(--text-primary)]">${formatPercent(s.conversionPct, 0)}</strong></div>
                  <div>Agreg.: <strong class="text-[var(--text-primary)]">${formatPercent(s.crossSellPct, 0)}</strong></div>
                  <div>Ticket: <strong class="text-[var(--text-primary)]">${formatCurrency(s.ticketAvg)}</strong></div>
                </div>
              </div>
            `,
              )
              .join('')}
          </div>
          <!-- Tabela desktop -->
          <div class="hidden md:block overflow-x-auto">
            <table class="w-full text-sm text-left">
              <thead>
                <tr class="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-muted)]">
                  <th class="py-2 pr-3">Vendedor</th>
                  <th class="py-2 px-3 text-right">Faturamento</th>
                  <th class="py-2 px-3 text-right">Meta Mês</th>
                  <th class="py-2 px-3 text-right">Pedidos</th>
                  <th class="py-2 px-3 text-right">Ticket Médio</th>
                  <th class="py-2 px-3 text-right">Conversão</th>
                  <th class="py-2 pl-3 text-right">Venda Agregada</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)] tabular-nums">
                ${m.sellerPerformance
                  .map(
                    (s) => `
                  <tr>
                    <td class="py-2.5 pr-3 font-semibold">${escapeHtml(s.sellerName)}</td>
                    <td class="py-2.5 px-3 text-right font-bold">${formatCurrency(s.revenue)}</td>
                    <td class="py-2.5 px-3 text-right text-[var(--text-muted)]">${formatCurrency(s.goal)}</td>
                    <td class="py-2.5 px-3 text-right">${s.salesCount}</td>
                    <td class="py-2.5 px-3 text-right">${formatCurrency(s.ticketAvg)}</td>
                    <td class="py-2.5 px-3 text-right font-semibold ${s.conversionPct >= m.goalTargets.conversionGoalPct ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}">${formatPercent(s.conversionPct)}</td>
                    <td class="py-2.5 pl-3 text-right font-semibold ${s.crossSellPct >= m.goalTargets.crossSellGoalPct ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--text-primary)]'}">${formatPercent(s.crossSellPct)}</td>
                  </tr>
                `,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : `<p class="text-sm text-[var(--text-muted)] py-6 text-center">Nenhum dado de vendedor para o filtro atual.</p>`
        }
      </section>
      `
      }
    </div>
  `;
}

export function bindDashboardView(root: HTMLElement, rerender: () => void): void {
  const { dataset, filters, theme } = getState();
  bindFilterBar(root, rerender);

  root.querySelector('[data-go-huddle]')?.addEventListener('click', () => navigate('huddle'));
  root.querySelector('[data-go-settings]')?.addEventListener('click', () => navigate('settings'));
  root.querySelector('[data-go-calls]')?.addEventListener('click', () =>
    navigate('operations', { operationsTab: 'calls' }),
  );
  root.querySelector('[data-quick-call]')?.addEventListener('click', () => openQuickAction('call'));
  root.querySelectorAll<HTMLButtonElement>('[data-open-xray]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset['openXray']);
      if (Number.isFinite(id) && id > 0) navigate('client-xray', { clientId: id });
    });
  });

  if (dataset.clients.length === 0 && dataset.sales.length === 0) return;

  const m = computeDashboardMetrics(dataset, filters);
  const openXRay = (clientId: number) => navigate('client-xray', { clientId });

  renderRevenueComparisonChart('chart-revenue-comp', m.revenueSeries, m.compRange !== null, theme);
  if (m.topClients.length > 0) {
    renderHorizontalClientChart('chart-top-clients', m.topClients, 'top', theme, openXRay);
  }
  if (m.racNegativeComps.length > 0) {
    renderHorizontalClientChart('chart-rac-clients', m.racNegativeComps, 'rac', theme, openXRay);
  }
  if (m.quotes.lossBreakdown.length > 0) {
    renderLossReasonsDoughnut('chart-loss-reasons', m.quotes.lossBreakdown, theme);
  }
  if (m.channelMix.length > 0) {
    renderChannelMixDoughnut('chart-channel-mix', m.channelMix, theme);
  }
  if (m.sellerPerformance.length > 0) {
    renderSellerPerformanceChart('chart-seller-perf', m.sellerPerformance, theme);
  }
}
