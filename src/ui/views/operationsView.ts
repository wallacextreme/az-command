import { bindFilterBar, renderFilterBar } from '../../components/filterBar';
import { icon } from '../../components/icons';
import { renderEmptyState } from '../../components/uiHelpers';
import { computeDashboardMetrics } from '../../core/analytics';
import {
  CALL_OUTCOME_LABELS,
  CALL_TYPE_LABELS,
  CHANNEL_LABELS,
  LOSS_REASON_LABELS,
  PAYMENT_LABELS,
  QUOTE_STATUS_LABELS,
  escapeHtml,
  formatCurrency,
  formatDateTimeBr,
  formatMinutes,
  formatPercent,
} from '../../core/format';
import {
  getState,
  navigate,
  openQuickAction,
  refreshDataset,
  setOperationsTab,
  showToast,
} from '../../core/store';
import type { LossReason, OperationsTab } from '../../core/types';
import { exportToCsv } from '../../db/backup';
import { db } from '../../db/schema';

function tabBtn(tab: OperationsTab, active: OperationsTab, label: string, count: number): string {
  const cls =
    tab === active
      ? 'bg-orange-500 text-white border-orange-500'
      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]';
  return `
    <button type="button" data-op-tab="${tab}" class="shrink-0 min-h-[44px] px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${cls}">
      <span>${label}</span>
      <span class="px-1.5 py-0.5 rounded-full text-[10px] ${tab === active ? 'bg-black/20' : 'bg-[var(--bg-surface)]'}">${count}</span>
    </button>
  `;
}

export function renderOperationsView(): string {
  const { dataset, filters, operationsTab } = getState();
  const m = computeDashboardMetrics(dataset, filters);
  const clientName = (id: number) => dataset.clients.find((c) => c.id === id)?.name ?? `Oficina #${id}`;

  let contentHtml = '';

  if (operationsTab === 'sales') {
    contentHtml =
      m.filteredSales.length === 0
        ? renderEmptyState('Sem vendas no filtro', 'Registre uma venda pelo botão + ou ajuste os filtros.')
        : `
        <div class="grid grid-cols-1 md:hidden gap-2.5">
          ${m.filteredSales
            .slice(0, 60)
            .map(
              (s) => `
            <article class="card-surface p-3.5 space-y-1.5">
              <div class="flex items-start justify-between gap-2">
                <button type="button" data-open-xray="${s.clientId}" class="text-sm font-bold text-left hover:text-orange-500">${escapeHtml(clientName(s.clientId))}</button>
                <span class="text-base font-extrabold tabular-nums text-orange-500 shrink-0">${formatCurrency(s.totalValue)}</span>
              </div>
              <p class="text-xs text-[var(--text-muted)]">${formatDateTimeBr(s.date)} • ${escapeHtml(s.sellerName)} • ${CHANNEL_LABELS[s.channel]}</p>
              <div class="flex flex-wrap gap-1.5 text-[11px]">
                <span class="px-2 py-0.5 rounded bg-[var(--bg-elevated)] font-semibold">${PAYMENT_LABELS[s.paymentMethod]}</span>
                <span class="px-2 py-0.5 rounded bg-[var(--bg-elevated)]">${s.itemsCount} itens</span>
                ${s.hasCrossSell ? `<span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">Agregada +${formatCurrency(s.crossSellValue)}</span>` : ''}
                ${s.campaignTag ? `<span class="px-2 py-0.5 rounded bg-orange-500/15 text-orange-600 dark:text-orange-300 font-semibold">${escapeHtml(s.campaignTag)}</span>` : ''}
              </div>
            </article>
          `,
            )
            .join('')}
        </div>
        <div class="hidden md:block card-surface overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead>
              <tr class="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <th class="p-3">Data</th>
                <th class="p-3">Oficina</th>
                <th class="p-3">Vendedor</th>
                <th class="p-3">Canal</th>
                <th class="p-3">Pagto</th>
                <th class="p-3">Campanha</th>
                <th class="p-3 text-right">Agregada</th>
                <th class="p-3 text-right">Valor</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border-subtle)] tabular-nums">
              ${m.filteredSales
                .slice(0, 120)
                .map(
                  (s) => `
                <tr class="hover:bg-[var(--bg-elevated)]/60">
                  <td class="p-3 text-xs text-[var(--text-muted)] whitespace-nowrap">${formatDateTimeBr(s.date)}</td>
                  <td class="p-3 font-semibold"><button type="button" data-open-xray="${s.clientId}" class="hover:text-orange-500 cursor-pointer text-left">${escapeHtml(clientName(s.clientId))}</button></td>
                  <td class="p-3">${escapeHtml(s.sellerName)}</td>
                  <td class="p-3">${CHANNEL_LABELS[s.channel]}</td>
                  <td class="p-3">${PAYMENT_LABELS[s.paymentMethod]}</td>
                  <td class="p-3 text-xs">${s.campaignTag ? escapeHtml(s.campaignTag) : '-'}</td>
                  <td class="p-3 text-right">${s.hasCrossSell ? `<span class="text-emerald-600 dark:text-emerald-400 font-semibold">${formatCurrency(s.crossSellValue)}</span>` : '-'}</td>
                  <td class="p-3 text-right font-bold">${formatCurrency(s.totalValue)}</td>
                </tr>
              `,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
  } else if (operationsTab === 'quotes') {
    contentHtml =
      m.filteredQuotes.length === 0
        ? renderEmptyState('Sem orçamentos no filtro', 'Registre um orçamento pelo botão + ou ajuste os filtros.')
        : `
        <div class="space-y-2.5">
          ${m.filteredQuotes
            .slice(0, 80)
            .map((q) => {
              const outWa =
                q.channel === 'WHATSAPP' && q.whatsappResponseMinutes > m.goalTargets.maxWhatsappSlaMin;
              return `
              <article class="card-surface p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div class="space-y-1 min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <button type="button" data-open-xray="${q.clientId}" class="text-sm font-bold hover:text-orange-500 cursor-pointer">${escapeHtml(clientName(q.clientId))}</button>
                    <span class="px-2 py-0.5 rounded text-[11px] font-bold ${
                      q.status === 'FECHADO'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : q.status === 'PERDIDO'
                          ? 'bg-red-500/15 text-red-600 dark:text-red-300'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }">${QUOTE_STATUS_LABELS[q.status]}</span>
                    ${q.lossReason ? `<span class="text-[11px] font-semibold text-red-600 dark:text-red-400">${escapeHtml(LOSS_REASON_LABELS[q.lossReason])}</span>` : ''}
                    ${
                      q.channel === 'WHATSAPP'
                        ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded ${outWa ? 'bg-red-500/15 text-red-600 dark:text-red-400' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}">WA ${q.whatsappResponseMinutes}m</span>`
                        : ''
                    }
                  </div>
                  <p class="text-xs text-[var(--text-muted)]">${formatDateTimeBr(q.date)} • ${escapeHtml(q.sellerName)} • ${CHANNEL_LABELS[q.channel]}</p>
                  ${q.notes ? `<p class="text-xs text-[var(--text-secondary)]">${escapeHtml(q.notes)}</p>` : ''}
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="text-base font-extrabold tabular-nums">${formatCurrency(q.estimatedValue)}</span>
                  ${
                    q.status === 'ABERTO' && q.id !== undefined
                      ? `
                    <button type="button" data-q-win="${q.id}" class="min-h-[38px] px-2.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">Fechar</button>
                    <button type="button" data-q-lose="${q.id}" class="min-h-[38px] px-2.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer">Perder</button>
                  `
                      : ''
                  }
                </div>
              </article>
            `;
            })
            .join('')}
        </div>
      `;
  } else if (operationsTab === 'calls') {
    contentHtml = `
      <section class="card-surface p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold">Lista Sugerida — Rotina 10/10 de Hoje</h2>
            <p class="text-xs text-[var(--text-muted)]">${m.routine1010.callsToday} de ${m.routine1010.goalToday} ligações feitas hoje</p>
          </div>
          <button type="button" data-qa-call class="btn-primary text-xs">${icon('phone', 'w-4 h-4')} Nova Ligação</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          ${m.routine1010.prioritySuggestions
            .map(
              (s) => `
            <div class="rounded-lg border p-3 flex items-center justify-between gap-2 ${
              s.calledToday
                ? 'border-emerald-500/35 bg-emerald-500/10'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
            }">
              <div class="min-w-0">
                <button type="button" data-open-xray="${s.client.id ?? ''}" class="text-sm font-bold truncate hover:text-orange-500 cursor-pointer block">${escapeHtml(s.client.name)}</button>
                <p class="text-[11px] text-[var(--text-muted)] truncate">${escapeHtml(s.reason)}</p>
              </div>
              ${
                s.calledToday
                  ? `<span class="text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">✓ Feita</span>`
                  : `<button type="button" data-qa-call-id="${s.client.id ?? ''}" class="min-h-[38px] px-3 rounded-lg bg-orange-500 text-white text-xs font-bold shrink-0 cursor-pointer">Ligar</button>`
              }
            </div>
          `,
            )
            .join('')}
        </div>
      </section>

      <section class="card-surface p-4 space-y-2.5">
        <h2 class="text-base font-bold">Histórico de Ligações</h2>
        ${
          m.filteredCalls.length === 0
            ? `<p class="text-sm text-[var(--text-muted)] py-4">Nenhuma ligação no período filtrado.</p>`
            : `<div class="divide-y divide-[var(--border-subtle)]">
              ${m.filteredCalls
                .slice(0, 80)
                .map(
                  (c) => `
                <div class="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <button type="button" data-open-xray="${c.clientId}" class="font-bold text-sm hover:text-orange-500 cursor-pointer">${escapeHtml(clientName(c.clientId))}</button>
                    <p class="text-[var(--text-muted)]">${CALL_TYPE_LABELS[c.type]} • <strong>${CALL_OUTCOME_LABELS[c.outcome]}</strong>${c.notes ? ` • ${escapeHtml(c.notes)}` : ''}</p>
                  </div>
                  <span class="text-[var(--text-muted)] tabular-nums">${formatDateTimeBr(c.date)}</span>
                </div>
              `,
                )
                .join('')}
            </div>`
        }
      </section>
    `;
  } else {
    contentHtml = `
      <section class="card-surface p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-base font-bold">Ranking de Motoboys (SLA)</h2>
          <button type="button" data-qa-delivery class="btn-primary text-xs">${icon('bike', 'w-4 h-4')} Nova Entrega</button>
        </div>
        ${
          m.courierPerformance.length > 0
            ? `
          <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            ${m.courierPerformance
              .map(
                (cp) => `
              <div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1">
                <div class="flex items-center justify-between">
                  <span class="font-bold text-sm">${escapeHtml(cp.courierName)}</span>
                  <span class="text-sm font-extrabold tabular-nums ${cp.onTimePct >= 85 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}">${formatPercent(cp.onTimePct)}</span>
                </div>
                <p class="text-[11px] text-[var(--text-muted)] tabular-nums">${cp.totalDeliveries} ent. • ${cp.delayedCount} atras. • Média ${formatMinutes(cp.avgMinutes)}</p>
                <p class="text-[11px] text-[var(--text-muted)] tabular-nums">Peça certa 1ª vez: <strong class="text-[var(--text-primary)]">${formatPercent(cp.firstTimeCorrectPct)}</strong></p>
              </div>
            `,
              )
              .join('')}
          </div>
        `
            : `<p class="text-xs text-[var(--text-muted)]">Sem entregas no período filtrado.</p>`
        }
      </section>

      <div class="space-y-2.5">
        ${m.filteredDeliveries
          .slice(0, 80)
          .map(
            (d) => `
          <article class="card-surface p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div class="space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <button type="button" data-open-xray="${d.clientId}" class="text-sm font-bold hover:text-orange-500 cursor-pointer">${escapeHtml(clientName(d.clientId))}</button>
                <span class="text-xs text-[var(--text-muted)]">• ${escapeHtml(d.courierName)}</span>
              </div>
              <p class="text-xs text-[var(--text-muted)] tabular-nums">${formatDateTimeBr(d.dispatchedAt)}${d.returnReason ? ` • Motivo troca: ${escapeHtml(d.returnReason)}` : ''}</p>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="px-2 py-1 rounded text-xs font-bold tabular-nums ${d.isDelayed ? 'bg-red-500/15 text-red-600 dark:text-red-400' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}">${d.actualMinutes}m / ${d.targetMinutes}m</span>
              ${
                d.correctPartFirstTime
                  ? `<span class="px-2 py-1 rounded text-[11px] font-semibold bg-[var(--bg-elevated)]">1ª vez OK</span>`
                  : `<span class="px-2 py-1 rounded text-[11px] font-bold bg-red-500/20 text-red-600 dark:text-red-300">Peça Errada</span>`
              }
            </div>
          </article>
        `,
          )
          .join('')}
      </div>
    `;
  }

  return `
    <div class="space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight">Operação Comercial</h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)]">Vendas, Orçamentos, Rotina 10/10 e Entregas filtrados</p>
        </div>
        <button type="button" data-export-csv class="btn-secondary text-xs sm:text-sm">
          ${icon('csv', 'w-4 h-4 text-emerald-500')}
          <span>Exportar CSV</span>
        </button>
      </div>

      ${renderFilterBar()}

      <div class="flex gap-2 overflow-x-auto pb-1">
        ${tabBtn('sales', operationsTab, 'Vendas', m.filteredSales.length)}
        ${tabBtn('quotes', operationsTab, 'Orçamentos', m.filteredQuotes.length)}
        ${tabBtn('calls', operationsTab, 'Rotina 10/10', m.filteredCalls.length)}
        ${tabBtn('deliveries', operationsTab, 'Entregas', m.filteredDeliveries.length)}
      </div>

      ${contentHtml}
    </div>
  `;
}

export function bindOperationsView(root: HTMLElement, rerender: () => void): void {
  const { dataset, filters, operationsTab } = getState();
  bindFilterBar(root, rerender);

  root.querySelectorAll<HTMLButtonElement>('[data-op-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset['opTab'] as OperationsTab | undefined;
      if (next) setOperationsTab(next);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-open-xray]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset['openXray']);
      if (Number.isFinite(id) && id > 0) navigate('client-xray', { clientId: id });
    });
  });

  root.querySelector('[data-qa-call]')?.addEventListener('click', () => openQuickAction('call'));
  root.querySelector('[data-qa-delivery]')?.addEventListener('click', () => openQuickAction('delivery'));
  root.querySelectorAll<HTMLButtonElement>('[data-qa-call-id]').forEach((btn) => {
    btn.addEventListener('click', () => openQuickAction('call', Number(btn.dataset['qaCallId'])));
  });

  root.querySelectorAll<HTMLButtonElement>('[data-q-win]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await db.quotes.update(Number(btn.dataset['qWin']), { status: 'FECHADO' });
      await refreshDataset();
      showToast('Orçamento fechado!');
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-q-lose]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const reasonInput = window.prompt(
        'Motivo da perda (1=Preço, 2=Sem estoque, 3=Prazo, 4=Sem retorno, 5=Outro):',
        '1',
      );
      if (reasonInput === null) return;
      const map: Record<string, LossReason> = {
        '1': 'PRECO',
        '2': 'SEM_ESTOQUE',
        '3': 'PRAZO_ENTREGA',
        '4': 'SEM_RETORNO',
        '5': 'OUTRO',
      };
      await db.quotes.update(Number(btn.dataset['qLose']), {
        status: 'PERDIDO',
        lossReason: map[reasonInput.trim()] ?? 'OUTRO',
      });
      await refreshDataset();
      showToast('Orçamento marcado como perdido.', 'info');
    });
  });

  root.querySelector('[data-export-csv]')?.addEventListener('click', () => {
    const m = computeDashboardMetrics(dataset, filters);
    const clientName = (id: number) => dataset.clients.find((c) => c.id === id)?.name ?? '';

    if (operationsTab === 'sales') {
      exportToCsv(
        'az-command-vendas.csv',
        ['Data', 'Oficina', 'Vendedor', 'Canal', 'Pagamento', 'Campanha', 'Itens', 'Venda Agregada', 'Valor Agregado', 'Valor Total'],
        m.filteredSales.map((s) => [
          formatDateTimeBr(s.date),
          clientName(s.clientId),
          s.sellerName,
          CHANNEL_LABELS[s.channel],
          PAYMENT_LABELS[s.paymentMethod],
          s.campaignTag,
          s.itemsCount,
          s.hasCrossSell ? 'SIM' : 'NÃO',
          s.crossSellValue.toFixed(2).replace('.', ','),
          s.totalValue.toFixed(2).replace('.', ','),
        ]),
      );
    } else if (operationsTab === 'quotes') {
      exportToCsv(
        'az-command-orcamentos.csv',
        ['Data', 'Oficina', 'Vendedor', 'Canal', 'Status', 'Motivo Perda', 'Resp WA (min)', 'Valor Estimado', 'Notas'],
        m.filteredQuotes.map((q) => [
          formatDateTimeBr(q.date),
          clientName(q.clientId),
          q.sellerName,
          CHANNEL_LABELS[q.channel],
          QUOTE_STATUS_LABELS[q.status],
          q.lossReason ? LOSS_REASON_LABELS[q.lossReason] : '',
          q.whatsappResponseMinutes,
          q.estimatedValue.toFixed(2).replace('.', ','),
          q.notes,
        ]),
      );
    } else if (operationsTab === 'calls') {
      exportToCsv(
        'az-command-ligacoes.csv',
        ['Data', 'Oficina', 'Tipo', 'Resultado', 'Próxima Ação', 'Notas'],
        m.filteredCalls.map((c) => [
          formatDateTimeBr(c.date),
          clientName(c.clientId),
          CALL_TYPE_LABELS[c.type],
          CALL_OUTCOME_LABELS[c.outcome],
          c.nextActionDate ?? '',
          c.notes,
        ]),
      );
    } else {
      exportToCsv(
        'az-command-entregas.csv',
        ['Saída', 'Oficina', 'Motoboy', 'Meta (min)', 'Real (min)', 'Atrasada', 'Peça Certa 1ª Vez', 'Motivo Troca'],
        m.filteredDeliveries.map((d) => [
          formatDateTimeBr(d.dispatchedAt),
          clientName(d.clientId),
          d.courierName,
          d.targetMinutes,
          d.actualMinutes,
          d.isDelayed ? 'SIM' : 'NÃO',
          d.correctPartFirstTime ? 'SIM' : 'NÃO',
          d.returnReason ?? '',
        ]),
      );
    }
    showToast('CSV exportado!');
  });
}
