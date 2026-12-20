import { renderClientEvolutionChart } from '../../components/charts';
import { openClientFormModal } from '../../components/clientModal';
import { icon } from '../../components/icons';
import {
  renderDeltaBadge,
  renderEmptyState,
  renderProgressBar,
  renderStatusBadge,
  renderTierBadge,
} from '../../components/uiHelpers';
import { computeClientXRay, getActiveMaxWhatsappSla } from '../../core/analytics';
import { toLocalDateStr } from '../../core/dates';
import {
  CALL_OUTCOME_LABELS,
  CALL_TYPE_LABELS,
  LOSS_REASON_LABELS,
  QUOTE_STATUS_LABELS,
  escapeHtml,
  formatCurrency,
  formatDateBr,
  formatDateTimeBr,
  formatMinutes,
  formatPercent,
  formatPhoneHref,
} from '../../core/format';
import {
  getState,
  navigate,
  openQuickAction,
  refreshDataset,
  showToast,
} from '../../core/store';
import type { CallOutcome, ClientStatus, LossReason } from '../../core/types';
import { db } from '../../db/schema';

let chartMode: 'daily' | 'monthly' = 'monthly';

export function renderClientXRayView(): string {
  const { dataset, selectedClientId } = getState();
  const client = dataset.clients.find((c) => c.id === selectedClientId);

  if (!client) {
    return renderEmptyState(
      'Oficina não selecionada',
      'Escolha uma oficina na carteira para visualizar o Raio-X completo.',
      `<button type="button" data-back-clients class="btn-primary">${icon('back', 'w-4 h-4')} Voltar para Oficinas</button>`,
    );
  }

  const maxWaSla = getActiveMaxWhatsappSla(dataset);
  const xr = computeClientXRay(client, dataset, new Date(), maxWaSla);
  const goalTone = xr.goalProgressPct >= 100 ? 'ok' : xr.goalProgressPct >= 65 ? 'orange' : 'danger';
  const showRacHighlight =
    client.status === 'EM_QUEDA' || client.status === 'RAC_INATIVO' || xr.monthDelta.diff < 0;

  return `
    <div class="space-y-4">
      <!-- Cabeçalho Raio-X -->
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="space-y-1">
          <button type="button" data-back-clients class="text-xs font-semibold text-orange-500 hover:underline flex items-center gap-1 cursor-pointer">
            ${icon('back', 'w-4 h-4')} Voltar para Oficinas
          </button>
          <div class="flex items-center gap-2 flex-wrap">
            ${renderTierBadge(client.tier)}
            <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight">${escapeHtml(client.name)}</h1>
            ${renderStatusBadge(client.status)}
          </div>
          <p class="text-xs sm:text-sm text-[var(--text-muted)]">
            ${escapeHtml(client.contactName)} • ${escapeHtml(client.region)} •
            <a href="${escapeHtml(formatPhoneHref(client.phoneWhatsApp))}" target="_blank" rel="noopener noreferrer" class="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">
              WhatsApp ${escapeHtml(client.phoneWhatsApp)}
            </a>
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <button type="button" data-qa-sale class="btn-primary text-xs sm:text-sm">${icon('cart', 'w-4 h-4')} Nova Venda</button>
          <button type="button" data-qa-quote class="btn-secondary text-xs sm:text-sm">${icon('fileText', 'w-4 h-4')} Orçamento</button>
          <button type="button" data-edit-client class="btn-secondary text-xs sm:text-sm">${icon('settings', 'w-4 h-4')} Editar</button>
        </div>
      </div>

      <!-- Resumo Financeiro -->
      <section class="grid grid-cols-2 lg:grid-cols-6 gap-2.5 sm:gap-3">
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Hoje</p>
          <p class="text-lg font-extrabold tabular-nums mt-0.5">${formatCurrency(xr.todayRevenue)}</p>
        </div>
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Semana (7d)</p>
          <p class="text-lg font-extrabold tabular-nums mt-0.5">${formatCurrency(xr.weekRevenue)}</p>
        </div>
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Mês Atual</p>
          <p class="text-lg font-extrabold tabular-nums mt-0.5 text-orange-500">${formatCurrency(xr.monthRevenue)}</p>
        </div>
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Mês Anterior</p>
          <p class="text-lg font-extrabold tabular-nums mt-0.5">${formatCurrency(xr.prevMonthRevenue)}</p>
        </div>
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Ticket Médio</p>
          <p class="text-lg font-extrabold tabular-nums mt-0.5">${formatCurrency(xr.ticketAvg)}</p>
        </div>
        <div class="card-surface p-3.5 col-span-2 lg:col-span-1 space-y-1">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Meta Mensal</p>
          <p class="text-base font-extrabold tabular-nums">${formatPercent(xr.goalProgressPct, 0)}</p>
          ${renderProgressBar(xr.goalProgressPct, goalTone)}
          <p class="text-[10px] text-[var(--text-muted)] tabular-nums">${formatCurrency(client.monthlyGoal)}</p>
        </div>
      </section>

      <div class="card-surface p-3 flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-semibold text-[var(--text-muted)]">Variação Mês Atual vs Mês Anterior (Comps):</span>
        ${renderDeltaBadge(xr.monthDelta, { unit: 'currency' })}
      </div>

      <!-- Gráfico de Evolução -->
      <section class="card-surface p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold">Evolução de Compras da Oficina</h2>
            <p class="text-xs text-[var(--text-muted)]">${chartMode === 'monthly' ? 'Últimos 6 meses' : 'Últimos 30 dias'}</p>
          </div>
          <div class="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
            <button type="button" data-chart-mode="daily" class="px-3 py-1.5 min-h-[36px] rounded-md text-xs font-bold cursor-pointer ${chartMode === 'daily' ? 'bg-orange-500 text-white' : 'text-[var(--text-secondary)]'}">Diário</button>
            <button type="button" data-chart-mode="monthly" class="px-3 py-1.5 min-h-[36px] rounded-md text-xs font-bold cursor-pointer ${chartMode === 'monthly' ? 'bg-orange-500 text-white' : 'text-[var(--text-secondary)]'}">Mensal</button>
          </div>
        </div>
        <div class="chart-box"><canvas id="chart-client-evolution"></canvas></div>
      </section>

      <!-- Plano de Ação RAC -->
      <section class="card-surface p-4 space-y-3 ${showRacHighlight ? 'border-red-500/45 bg-red-500/[0.04]' : ''}">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            ${icon('alert', `w-5 h-5 ${showRacHighlight ? 'text-red-500' : 'text-orange-500'}`)}
            <div>
              <h2 class="text-base font-bold">Plano de Ação RAC</h2>
              <p class="text-xs text-[var(--text-muted)]">Registre a ação de recuperação e data de cobrança</p>
            </div>
          </div>
        </div>
        <form id="xray-rac-form" class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="sm:col-span-2">
              <label for="rac-plan" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Ação de recuperação / comercial</label>
              <textarea id="rac-plan" name="racActionPlan" rows="2" placeholder="Ex.: Enviar condição especial de freios e confirmar visita técnica..." class="input-field">${escapeHtml(client.racActionPlan ?? '')}</textarea>
            </div>
            <div class="space-y-2">
              <div>
                <label for="rac-due" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Data de Cobrança</label>
                <input id="rac-due" name="racDueDate" type="date" value="${escapeHtml(client.racDueDate ?? toLocalDateStr(new Date()))}" class="input-field" />
              </div>
              <div>
                <label for="rac-status" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Status da Conta</label>
                <select id="rac-status" name="status" class="input-field">
                  <option value="ATIVO" ${client.status === 'ATIVO' ? 'selected' : ''}>Ativo</option>
                  <option value="EM_QUEDA" ${client.status === 'EM_QUEDA' ? 'selected' : ''}>Em Queda</option>
                  <option value="RAC_INATIVO" ${client.status === 'RAC_INATIVO' ? 'selected' : ''}>RAC Inativo</option>
                  <option value="PROSPECT" ${client.status === 'PROSPECT' ? 'selected' : ''}>Prospect</option>
                </select>
              </div>
            </div>
          </div>
          <button type="submit" class="btn-primary text-xs sm:text-sm">${icon('check', 'w-4 h-4')} Salvar Plano RAC</button>
        </form>
      </section>

      <!-- Termômetro Operacional -->
      <section class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Venda Agregada</p>
          <p class="text-lg font-extrabold tabular-nums mt-0.5">${formatPercent(xr.crossSellPct)}</p>
          <p class="text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums">+${formatCurrency(xr.crossSellValue)}</p>
        </div>
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">SLA WhatsApp</p>
          <p class="text-lg font-extrabold tabular-nums mt-0.5">${xr.whatsappQuotesCount > 0 ? formatMinutes(xr.avgWhatsappMinutes) : '-'}</p>
          <p class="text-[11px] text-[var(--text-muted)] tabular-nums">${formatPercent(xr.whatsappWithinSlaPct, 0)} no prazo (≤${maxWaSla}m)</p>
        </div>
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Orçamentos</p>
          <p class="text-sm font-bold mt-1 tabular-nums">
            <span class="text-amber-500">${xr.openQuotes.length} ab.</span> •
            <span class="text-emerald-500">${xr.wonQuotes.length} fech.</span> •
            <span class="text-red-500">${xr.lostQuotes.length} perd.</span>
          </p>
        </div>
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Entregas</p>
          <p class="text-sm font-bold mt-1 tabular-nums">
            <span class="${xr.delayedDeliveriesCount > 0 ? 'text-red-500' : 'text-emerald-500'}">${xr.delayedDeliveriesCount} atras.</span> •
            <span class="${xr.wrongPartCount > 0 ? 'text-red-500' : 'text-emerald-500'}">${xr.wrongPartCount} peça errada</span>
          </p>
        </div>
      </section>

      <!-- Registro de Ligação em 2 toques + Histórico -->
      <section class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="card-surface p-4 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-base font-bold">Ligações (10/10 & RAC)</h2>
            <button type="button" data-qa-call class="text-xs font-bold text-orange-500 hover:underline cursor-pointer">+ Detalhada</button>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <span class="text-[11px] font-semibold text-[var(--text-muted)] w-full">Registro rápido (1 toque):</span>
            <button type="button" data-fast-call="ORCAMENTO_GERADO" class="btn-secondary text-xs py-1.5 px-2.5 min-h-[38px]">Orç. Gerado</button>
            <button type="button" data-fast-call="VENDA_FECHADA" class="btn-secondary text-xs py-1.5 px-2.5 min-h-[38px]">Venda Fechada</button>
            <button type="button" data-fast-call="SEM_DEMANDA_HOJE" class="btn-secondary text-xs py-1.5 px-2.5 min-h-[38px]">Sem Demanda</button>
            <button type="button" data-fast-call="NAO_ATENDEU" class="btn-secondary text-xs py-1.5 px-2.5 min-h-[38px]">Não Atendeu</button>
          </div>
          <div class="divide-y divide-[var(--border-subtle)] max-h-64 overflow-y-auto">
            ${
              xr.callsHistory.length > 0
                ? xr.callsHistory
                    .slice(0, 12)
                    .map(
                      (c) => `
                  <div class="py-2.5 space-y-0.5">
                    <div class="flex items-center justify-between text-xs">
                      <span class="font-bold">${escapeHtml(CALL_TYPE_LABELS[c.type])} • ${escapeHtml(CALL_OUTCOME_LABELS[c.outcome])}</span>
                      <span class="text-[var(--text-muted)] tabular-nums">${formatDateTimeBr(c.date)}</span>
                    </div>
                    ${c.notes ? `<p class="text-xs text-[var(--text-muted)]">${escapeHtml(c.notes)}</p>` : ''}
                  </div>
                `,
                    )
                    .join('')
                : `<p class="text-xs text-[var(--text-muted)] py-4">Nenhuma ligação registrada para esta oficina.</p>`
            }
          </div>
        </div>

        <div class="card-surface p-4 space-y-3">
          <h2 class="text-base font-bold">Histórico de Entregas</h2>
          <div class="divide-y divide-[var(--border-subtle)] max-h-72 overflow-y-auto">
            ${
              xr.deliveriesHistory.length > 0
                ? xr.deliveriesHistory
                    .slice(0, 12)
                    .map(
                      (d) => `
                  <div class="py-2.5 space-y-1">
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class="font-bold">${escapeHtml(d.courierName)}</span>
                      <span class="text-[var(--text-muted)] tabular-nums">${formatDateTimeBr(d.dispatchedAt)}</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span class="px-2 py-0.5 rounded font-bold tabular-nums ${d.isDelayed ? 'bg-red-500/15 text-red-600 dark:text-red-400' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}">
                        ${d.actualMinutes} min / SLA ${d.targetMinutes} min ${d.isDelayed ? '(ATRASADA)' : '(OK)'}
                      </span>
                      ${
                        !d.correctPartFirstTime
                          ? `<span class="px-2 py-0.5 rounded font-bold bg-red-500/20 text-red-600 dark:text-red-300">Peça errada: ${escapeHtml(d.returnReason ?? 'Troca')}</span>`
                          : `<span class="px-2 py-0.5 rounded font-semibold bg-[var(--bg-elevated)] text-[var(--text-secondary)]">Peça certa 1ª vez</span>`
                      }
                    </div>
                  </div>
                `,
                    )
                    .join('')
                : `<p class="text-xs text-[var(--text-muted)] py-4">Nenhuma entrega registrada.</p>`
            }
          </div>
        </div>
      </section>

      <!-- Orçamentos da Oficina -->
      <section class="card-surface p-4 space-y-3">
        <h2 class="text-base font-bold">Orçamentos da Oficina</h2>
        <div class="divide-y divide-[var(--border-subtle)] max-h-72 overflow-y-auto">
          ${
            [...xr.openQuotes, ...xr.wonQuotes, ...xr.lostQuotes].length > 0
              ? [...xr.openQuotes, ...xr.lostQuotes, ...xr.wonQuotes]
                  .slice(0, 15)
                  .map(
                    (q) => `
                <div class="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div class="space-y-0.5">
                    <div class="flex items-center gap-2">
                      <span class="font-bold tabular-nums">${formatCurrency(q.estimatedValue)}</span>
                      <span class="px-2 py-0.5 rounded font-bold ${
                        q.status === 'FECHADO'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : q.status === 'PERDIDO'
                            ? 'bg-red-500/15 text-red-600 dark:text-red-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }">${QUOTE_STATUS_LABELS[q.status]}</span>
                      ${q.lossReason ? `<span class="text-red-600 dark:text-red-400 font-semibold">${escapeHtml(LOSS_REASON_LABELS[q.lossReason])}</span>` : ''}
                    </div>
                    <p class="text-[var(--text-muted)]">${formatDateBr(q.date)} • ${escapeHtml(q.sellerName)}${q.whatsappResponseMinutes > 0 ? ` • WA ${q.whatsappResponseMinutes} min` : ''}</p>
                  </div>
                  ${
                    q.status === 'ABERTO' && q.id !== undefined
                      ? `
                    <div class="flex gap-1.5">
                      <button type="button" data-q-win="${q.id}" class="px-2.5 py-1.5 rounded-md bg-emerald-600 text-white font-bold cursor-pointer">Fechar</button>
                      <button type="button" data-q-lose="${q.id}" class="px-2.5 py-1.5 rounded-md bg-red-600 text-white font-bold cursor-pointer">Perder</button>
                    </div>
                  `
                      : ''
                  }
                </div>
              `,
                  )
                  .join('')
              : `<p class="text-xs text-[var(--text-muted)] py-4">Nenhum orçamento registrado.</p>`
          }
        </div>
      </section>
    </div>
  `;
}

export function bindClientXRayView(root: HTMLElement, rerender: () => void): void {
  const { dataset, selectedClientId, theme } = getState();
  const client = dataset.clients.find((c) => c.id === selectedClientId);

  root.querySelectorAll('[data-back-clients]').forEach((btn) => {
    btn.addEventListener('click', () => navigate('clients'));
  });

  if (!client || client.id === undefined) return;
  const cid = client.id;

  root.querySelector('[data-qa-sale]')?.addEventListener('click', () => openQuickAction('sale', cid));
  root.querySelector('[data-qa-quote]')?.addEventListener('click', () => openQuickAction('quote', cid));
  root.querySelector('[data-qa-call]')?.addEventListener('click', () => openQuickAction('call', cid));
  root.querySelector('[data-edit-client]')?.addEventListener('click', () => openClientFormModal(client));

  root.querySelectorAll<HTMLButtonElement>('[data-chart-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      chartMode = btn.dataset['chartMode'] === 'daily' ? 'daily' : 'monthly';
      rerender();
    });
  });

  const maxWaSla = getActiveMaxWhatsappSla(dataset);
  const xr = computeClientXRay(client, dataset, new Date(), maxWaSla);
  renderClientEvolutionChart(
    'chart-client-evolution',
    chartMode === 'daily' ? xr.dailySeries : xr.monthlySeries,
    chartMode,
    theme,
  );

  // Registro de ligação em 1 toque
  root.querySelectorAll<HTMLButtonElement>('[data-fast-call]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const outcome = btn.dataset['fastCall'] as CallOutcome | undefined;
      if (!outcome) return;
      await db.calls.add({
        clientId: cid,
        date: new Date().toISOString(),
        type:
          client.status === 'RAC_INATIVO' || client.status === 'EM_QUEDA'
            ? 'RAC_RECUPERACAO'
            : 'ROTINA_10_10',
        outcome,
        notes: 'Registro rápido pela ficha Raio-X.',
      });
      await refreshDataset();
      showToast('Ligação registrada!');
    });
  });

  // Plano RAC
  const racForm = root.querySelector<HTMLFormElement>('#xray-rac-form');
  racForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(racForm);
    await db.clients.update(cid, {
      racActionPlan: String(fd.get('racActionPlan') ?? '').trim(),
      racDueDate: String(fd.get('racDueDate') ?? ''),
      status: String(fd.get('status') ?? client.status) as ClientStatus,
    });
    await refreshDataset();
    showToast('Plano RAC atualizado!');
  });

  // Fechar / Perder orçamento aberto
  root.querySelectorAll<HTMLButtonElement>('[data-q-win]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const qid = Number(btn.dataset['qWin']);
      await db.quotes.update(qid, { status: 'FECHADO' });
      await refreshDataset();
      showToast('Orçamento marcado como FECHADO!');
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-q-lose]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const qid = Number(btn.dataset['qLose']);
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
      await db.quotes.update(qid, {
        status: 'PERDIDO',
        lossReason: map[reasonInput.trim()] ?? 'OUTRO',
      });
      await refreshDataset();
      showToast('Orçamento marcado como PERDIDO.', 'info');
    });
  });
}
