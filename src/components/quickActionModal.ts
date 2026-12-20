import { computeDashboardMetrics, getActiveMaxWhatsappSla, getUniqueOptions } from '../core/analytics';
import { toLocalDateStr } from '../core/dates';
import { escapeHtml } from '../core/format';
import {
  closeQuickAction,
  getState,
  openQuickAction,
  refreshDataset,
  showToast,
  type QuickActionTab,
} from '../core/store';
import type {
  CallOutcome,
  CallType,
  LossReason,
  PaymentMethod,
  QuoteStatus,
  SalesChannel,
} from '../core/types';
import { db } from '../db/schema';
import { DEMO_CAMPAIGNS, DEMO_COURIERS, DEMO_SELLERS } from '../db/seed';
import { icon } from './icons';

function renderTabButton(tab: QuickActionTab, active: QuickActionTab, label: string, ico: 'cart' | 'fileText' | 'phone' | 'bike'): string {
  const isAct = tab === active;
  const cls = isAct
    ? 'bg-orange-500 text-white border-orange-500'
    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]';
  return `
    <button type="button" data-qa-tab="${tab}" class="min-h-[44px] px-2.5 py-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${cls}">
      ${icon(ico, 'w-4 h-4')}
      <span>${label}</span>
    </button>
  `;
}

export function renderQuickActionModal(): string {
  const state = getState();
  if (!state.quickActionOpen) return '';

  const tab = state.quickActionTab;
  const { dataset, filters } = state;
  const clients = [...dataset.clients].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const preClientId = state.quickActionClientId;
  const options = getUniqueOptions(dataset);
  const sellers = options.sellers.length > 0 ? options.sellers : [...DEMO_SELLERS];
  const couriers = options.couriers.length > 0 ? options.couriers : [...DEMO_COURIERS];
  const campaigns = options.campaigns.length > 0 ? options.campaigns : [...DEMO_CAMPAIGNS];
  const maxWaSla = getActiveMaxWhatsappSla(dataset);
  const today = toLocalDateStr(new Date());

  const clientOptionsHtml = clients
    .map(
      (c) =>
        `<option value="${c.id ?? ''}" ${preClientId === c.id ? 'selected' : ''}>${escapeHtml(c.name)} (${c.tier})</option>`,
    )
    .join('');

  let bodyHtml = '';

  if (clients.length === 0) {
    bodyHtml = `
      <div class="p-6 text-center space-y-3">
        <p class="text-sm text-[var(--text-secondary)]">Cadastre ao menos uma oficina PJ antes de registrar vendas, orçamentos, ligações ou entregas.</p>
      </div>
    `;
  } else if (tab === 'sale') {
    const recentQuotes = dataset.quotes.filter((q) => q.status === 'ABERTO').slice(0, 15);
    bodyHtml = `
      <form id="qa-sale-form" class="space-y-3.5">
        <div>
          <label for="qa-sale-client" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Oficina / Cliente PJ *</label>
          <select id="qa-sale-client" name="clientId" required class="input-field">${clientOptionsHtml}</select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="qa-sale-value" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Valor Total (R$) *</label>
            <input id="qa-sale-value" name="totalValue" type="number" step="0.01" min="0.01" required placeholder="0,00" class="input-field tabular-nums font-bold" />
          </div>
          <div>
            <label for="qa-sale-items" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Qtd. Itens *</label>
            <input id="qa-sale-items" name="itemsCount" type="number" min="1" value="1" required class="input-field tabular-nums" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="qa-sale-seller" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Vendedor</label>
            <select id="qa-sale-seller" name="sellerName" class="input-field">
              ${sellers.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="qa-sale-channel" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Canal</label>
            <select id="qa-sale-channel" name="channel" class="input-field">
              <option value="WHATSAPP">WhatsApp</option>
              <option value="TELEFONE">Telefone</option>
              <option value="BALCAO">Balcão</option>
              <option value="EXTERNO">Externo</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="qa-sale-payment" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Pagamento</label>
            <select id="qa-sale-payment" name="paymentMethod" class="input-field">
              <option value="PIX">PIX</option>
              <option value="FATURADO">Faturado</option>
              <option value="CARTAO">Cartão</option>
              <option value="DINHEIRO">Dinheiro</option>
            </select>
          </div>
          <div>
            <label for="qa-sale-campaign" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Campanha</label>
            <select id="qa-sale-campaign" name="campaignTag" class="input-field">
              <option value="">Sem campanha</option>
              ${campaigns.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="rounded-lg border border-orange-500/35 bg-orange-500/10 p-3 space-y-2.5">
          <label class="flex items-center justify-between gap-3 cursor-pointer min-h-[36px]">
            <span class="text-sm font-semibold text-[var(--text-primary)]">Teve venda agregada (cross-sell)?</span>
            <input id="qa-sale-cs-toggle" name="hasCrossSell" type="checkbox" class="w-5 h-5 accent-orange-500 rounded" />
          </label>
          <div id="qa-sale-cs-wrap" class="hidden">
            <label for="qa-sale-cs-value" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Valor da venda agregada (R$)</label>
            <input id="qa-sale-cs-value" name="crossSellValue" type="number" step="0.01" min="0" value="0" class="input-field tabular-nums" />
          </div>
        </div>

        ${
          recentQuotes.length > 0
            ? `
          <div>
            <label for="qa-sale-quote" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Vincular orçamento aberto (opcional)</label>
            <select id="qa-sale-quote" name="quoteId" class="input-field text-sm">
              <option value="">Nenhum</option>
              ${recentQuotes
                .map((q) => {
                  const cName = dataset.clients.find((c) => c.id === q.clientId)?.name ?? 'Oficina';
                  return `<option value="${q.id ?? ''}">#${q.id} — ${escapeHtml(cName)} (R$ ${q.estimatedValue.toFixed(0)})</option>`;
                })
                .join('')}
            </select>
          </div>
        `
            : ''
        }

        <button type="submit" class="btn-primary w-full">${icon('check', 'w-5 h-5')} Registrar Venda</button>
      </form>
    `;
  } else if (tab === 'quote') {
    bodyHtml = `
      <form id="qa-quote-form" class="space-y-3.5">
        <div>
          <label for="qa-quote-client" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Oficina / Cliente PJ *</label>
          <select id="qa-quote-client" name="clientId" required class="input-field">${clientOptionsHtml}</select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="qa-quote-val" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Valor Estimado (R$) *</label>
            <input id="qa-quote-val" name="estimatedValue" type="number" step="0.01" min="1" required placeholder="0,00" class="input-field tabular-nums font-bold" />
          </div>
          <div>
            <label for="qa-quote-wa" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Resp. WhatsApp (min)</label>
            <input id="qa-quote-wa" name="whatsappResponseMinutes" type="number" step="0.5" min="0" value="3" class="input-field tabular-nums" />
          </div>
        </div>
        <div id="qa-wa-alert" class="hidden rounded-lg border border-red-500/40 bg-red-500/12 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400">
          Acima da meta de SLA WhatsApp (${maxWaSla} min).
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="qa-quote-seller" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Vendedor</label>
            <select id="qa-quote-seller" name="sellerName" class="input-field">
              ${sellers.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="qa-quote-channel" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Canal</label>
            <select id="qa-quote-channel" name="channel" class="input-field">
              <option value="WHATSAPP">WhatsApp</option>
              <option value="TELEFONE">Telefone</option>
              <option value="BALCAO">Balcão</option>
              <option value="EXTERNO">Externo</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="qa-quote-status" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Status</label>
            <select id="qa-quote-status" name="status" class="input-field">
              <option value="ABERTO">Aberto</option>
              <option value="FECHADO">Fechado</option>
              <option value="PERDIDO">Perdido</option>
            </select>
          </div>
          <div id="qa-quote-loss-wrap" class="hidden">
            <label for="qa-quote-loss" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Motivo da Perda</label>
            <select id="qa-quote-loss" name="lossReason" class="input-field">
              <option value="PRECO">Preço</option>
              <option value="SEM_ESTOQUE">Sem estoque</option>
              <option value="PRAZO_ENTREGA">Prazo de entrega</option>
              <option value="SEM_RETORNO">Sem retorno</option>
              <option value="OUTRO">Outro</option>
            </select>
          </div>
        </div>
        <div>
          <label for="qa-quote-notes" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Observações</label>
          <textarea id="qa-quote-notes" name="notes" rows="2" placeholder="Peças cotadas, condição combinada..." class="input-field"></textarea>
        </div>
        <button type="submit" class="btn-primary w-full">${icon('check', 'w-5 h-5')} Registrar Orçamento</button>
      </form>
    `;
  } else if (tab === 'call') {
    const metrics = computeDashboardMetrics(dataset, filters);
    const pendingSuggestions = metrics.routine1010.prioritySuggestions;
    bodyHtml = `
      <form id="qa-call-form" class="space-y-3.5">
        <div class="space-y-2">
          <p class="text-xs font-semibold text-[var(--text-muted)]">Top 10 Oficinas Prioritárias Hoje (toque para selecionar):</p>
          <div class="flex gap-1.5 overflow-x-auto pb-1">
            ${pendingSuggestions
              .map(
                (s) => `
              <button
                type="button"
                data-pick-call-client="${s.client.id ?? ''}"
                class="shrink-0 px-2.5 py-2 min-h-[38px] rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  s.calledToday
                    ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : preClientId === s.client.id
                      ? 'border-orange-500 bg-orange-500 text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                }"
              >
                ${s.calledToday ? '✓ ' : ''}${escapeHtml(s.client.name)}
              </button>
            `,
              )
              .join('')}
          </div>
        </div>
        <div>
          <label for="qa-call-client" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Oficina *</label>
          <select id="qa-call-client" name="clientId" required class="input-field">${clientOptionsHtml}</select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="qa-call-type" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Tipo</label>
            <select id="qa-call-type" name="type" class="input-field">
              <option value="ROTINA_10_10">Rotina 10/10</option>
              <option value="RAC_RECUPERACAO">RAC Recuperação</option>
              <option value="POS_VENDA">Pós-Venda</option>
              <option value="PROSPECCAO">Prospecção</option>
            </select>
          </div>
          <div>
            <label for="qa-call-outcome" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Resultado</label>
            <select id="qa-call-outcome" name="outcome" class="input-field">
              <option value="ORCAMENTO_GERADO">Orçamento gerado</option>
              <option value="VENDA_FECHADA">Venda fechada</option>
              <option value="SEM_DEMANDA_HOJE">Sem demanda hoje</option>
              <option value="NAO_ATENDEU">Não atendeu</option>
              <option value="REAGENDADO">Reagendado</option>
            </select>
          </div>
        </div>
        <div>
          <label for="qa-call-next" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Próximo Contato (opcional)</label>
          <input id="qa-call-next" name="nextActionDate" type="date" value="${today}" class="input-field" />
        </div>
        <div>
          <label for="qa-call-notes" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Notas</label>
          <textarea id="qa-call-notes" name="notes" rows="2" placeholder="Resumo rápido da conversa..." class="input-field"></textarea>
        </div>
        <button type="submit" class="btn-primary w-full">${icon('phone', 'w-5 h-5')} Registrar Ligação</button>
      </form>
    `;
  } else {
    const recentSales = [...dataset.sales].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20);
    bodyHtml = `
      <form id="qa-delivery-form" class="space-y-3.5">
        <div>
          <label for="qa-del-client" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Oficina *</label>
          <select id="qa-del-client" name="clientId" required class="input-field">${clientOptionsHtml}</select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="qa-del-courier" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Motoboy *</label>
            <select id="qa-del-courier" name="courierName" class="input-field">
              ${couriers.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="qa-del-sale" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Pedido (opcional)</label>
            <select id="qa-del-sale" name="saleId" class="input-field text-sm">
              <option value="">Sem vínculo</option>
              ${recentSales
                .map((s) => {
                  const cName = dataset.clients.find((c) => c.id === s.clientId)?.name ?? 'Oficina';
                  return `<option value="${s.id ?? ''}">#${s.id} — ${escapeHtml(cName)} (R$ ${s.totalValue.toFixed(0)})</option>`;
                })
                .join('')}
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="qa-del-target" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Meta SLA (min)</label>
            <input id="qa-del-target" name="targetMinutes" type="number" min="5" value="45" required class="input-field tabular-nums" />
          </div>
          <div>
            <label for="qa-del-actual" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Tempo Real (min) *</label>
            <input id="qa-del-actual" name="actualMinutes" type="number" min="1" value="32" required class="input-field tabular-nums font-bold" />
          </div>
        </div>
        <div id="qa-del-sla-badge" class="rounded-lg border border-emerald-500/40 bg-emerald-500/12 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 text-center">
          NO PRAZO — 13 min de folga
        </div>
        <div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2.5">
          <label class="flex items-center justify-between gap-3 cursor-pointer min-h-[36px]">
            <span class="text-sm font-semibold">Peça certa na 1ª tentativa?</span>
            <input id="qa-del-correct" name="correctPartFirstTime" type="checkbox" checked class="w-5 h-5 accent-emerald-500 rounded" />
          </label>
          <div id="qa-del-return-wrap" class="hidden">
            <label for="qa-del-return" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Motivo da troca/devolução</label>
            <input id="qa-del-return" name="returnReason" type="text" placeholder="Ex.: Referência incorreta" class="input-field" />
          </div>
        </div>
        <button type="submit" class="btn-primary w-full">${icon('bike', 'w-5 h-5')} Registrar Entrega</button>
      </form>
    `;
  }

  return `
    <div class="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px]" data-qa-backdrop>
      <div class="w-full sm:max-w-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-t-2xl sm:rounded-2xl max-h-[92dvh] flex flex-col animate-slide-up shadow-2xl">
        <div class="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
          <div>
            <h2 class="text-base font-bold text-[var(--text-primary)]">Ação Rápida (10 seg)</h2>
            <p class="text-[11px] text-[var(--text-muted)]">Salva direto no banco offline</p>
          </div>
          <button type="button" data-qa-close class="tap-target flex items-center justify-center rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer" aria-label="Fechar lançamento rápido">
            ${icon('close', 'w-5 h-5')}
          </button>
        </div>

        <div class="px-4 pt-3 grid grid-cols-4 gap-1.5">
          ${renderTabButton('sale', tab, 'Venda', 'cart')}
          ${renderTabButton('quote', tab, 'Orç.', 'fileText')}
          ${renderTabButton('call', tab, '10/10', 'phone')}
          ${renderTabButton('delivery', tab, 'Entrega', 'bike')}
        </div>

        <div class="p-4 overflow-y-auto flex-1 pb-safe">
          ${bodyHtml}
        </div>
      </div>
    </div>
  `;
}

export function bindQuickActionModal(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>('[data-qa-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeQuickAction());
  });
  root.querySelectorAll<HTMLElement>('[data-qa-backdrop]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      if (ev.target === el) closeQuickAction();
    });
  });
  root.querySelectorAll<HTMLButtonElement>('[data-qa-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset['qaTab'] as QuickActionTab | undefined;
      if (next) openQuickAction(next, getState().quickActionClientId);
    });
  });

  // Venda
  const csToggle = root.querySelector<HTMLInputElement>('#qa-sale-cs-toggle');
  const csWrap = root.querySelector<HTMLElement>('#qa-sale-cs-wrap');
  csToggle?.addEventListener('change', () => {
    csWrap?.classList.toggle('hidden', !csToggle.checked);
  });

  const saleForm = root.querySelector<HTMLFormElement>('#qa-sale-form');
  saleForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(saleForm);
    const clientId = Number(fd.get('clientId'));
    const totalValue = Number(fd.get('totalValue'));
    const itemsCount = Math.max(1, Number(fd.get('itemsCount') ?? 1));
    const hasCrossSell = fd.get('hasCrossSell') === 'on';
    const crossSellValue = hasCrossSell ? Math.max(0, Number(fd.get('crossSellValue') ?? 0)) : 0;
    const quoteIdRaw = String(fd.get('quoteId') ?? '');
    const quoteId = quoteIdRaw ? Number(quoteIdRaw) : undefined;

    await db.sales.add({
      clientId,
      sellerName: String(fd.get('sellerName') ?? DEMO_SELLERS[0]),
      date: new Date().toISOString(),
      channel: String(fd.get('channel') ?? 'WHATSAPP') as SalesChannel,
      totalValue,
      itemsCount,
      hasCrossSell,
      crossSellValue,
      campaignTag: String(fd.get('campaignTag') ?? ''),
      paymentMethod: String(fd.get('paymentMethod') ?? 'PIX') as PaymentMethod,
      quoteId,
    });

    if (quoteId) {
      await db.quotes.update(quoteId, { status: 'FECHADO' });
    }

    closeQuickAction();
    await refreshDataset();
    showToast('Venda registrada com sucesso!');
  });

  // Orçamento
  const quoteStatus = root.querySelector<HTMLSelectElement>('#qa-quote-status');
  const lossWrap = root.querySelector<HTMLElement>('#qa-quote-loss-wrap');
  quoteStatus?.addEventListener('change', () => {
    lossWrap?.classList.toggle('hidden', quoteStatus.value !== 'PERDIDO');
  });

  const waInput = root.querySelector<HTMLInputElement>('#qa-quote-wa');
  const waAlert = root.querySelector<HTMLElement>('#qa-wa-alert');
  const maxWaSla = getActiveMaxWhatsappSla(getState().dataset);
  const checkWa = () => {
    const val = Number(waInput?.value ?? 0);
    waAlert?.classList.toggle('hidden', val <= maxWaSla);
  };
  waInput?.addEventListener('input', checkWa);
  checkWa();

  const quoteForm = root.querySelector<HTMLFormElement>('#qa-quote-form');
  quoteForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(quoteForm);
    const status = String(fd.get('status') ?? 'ABERTO') as QuoteStatus;
    await db.quotes.add({
      clientId: Number(fd.get('clientId')),
      sellerName: String(fd.get('sellerName') ?? DEMO_SELLERS[0]),
      date: new Date().toISOString(),
      channel: String(fd.get('channel') ?? 'WHATSAPP') as SalesChannel,
      estimatedValue: Number(fd.get('estimatedValue')),
      status,
      lossReason: status === 'PERDIDO' ? (String(fd.get('lossReason') ?? 'OUTRO') as LossReason) : undefined,
      whatsappResponseMinutes: Math.max(0, Number(fd.get('whatsappResponseMinutes') ?? 0)),
      notes: String(fd.get('notes') ?? '').trim(),
    });
    closeQuickAction();
    await refreshDataset();
    showToast('Orçamento registrado!');
  });

  // Ligação 10/10
  root.querySelectorAll<HTMLButtonElement>('[data-pick-call-client]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset['pickCallClient'];
      const sel = root.querySelector<HTMLSelectElement>('#qa-call-client');
      if (sel && id) sel.value = id;
    });
  });

  const callForm = root.querySelector<HTMLFormElement>('#qa-call-form');
  callForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(callForm);
    const nextAction = String(fd.get('nextActionDate') ?? '');
    await db.calls.add({
      clientId: Number(fd.get('clientId')),
      date: new Date().toISOString(),
      type: String(fd.get('type') ?? 'ROTINA_10_10') as CallType,
      outcome: String(fd.get('outcome') ?? 'SEM_DEMANDA_HOJE') as CallOutcome,
      nextActionDate: nextAction || undefined,
      notes: String(fd.get('notes') ?? '').trim(),
    });
    closeQuickAction();
    await refreshDataset();
    showToast('Ligação registrada na rotina 10/10!');
  });

  // Entrega
  const targetIn = root.querySelector<HTMLInputElement>('#qa-del-target');
  const actualIn = root.querySelector<HTMLInputElement>('#qa-del-actual');
  const slaBadge = root.querySelector<HTMLElement>('#qa-del-sla-badge');
  const updateSlaBadge = () => {
    if (!slaBadge) return;
    const t = Math.max(1, Number(targetIn?.value ?? 45));
    const a = Math.max(0, Number(actualIn?.value ?? 0));
    const diff = a - t;
    if (diff > 0) {
      slaBadge.className =
        'rounded-lg border border-red-500/40 bg-red-500/12 px-3 py-2 text-xs font-bold text-red-700 dark:text-red-300 text-center';
      slaBadge.textContent = `ATRASADA — ${diff} min acima do SLA`;
    } else {
      slaBadge.className =
        'rounded-lg border border-emerald-500/40 bg-emerald-500/12 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 text-center';
      slaBadge.textContent = `NO PRAZO — ${Math.abs(diff)} min de folga`;
    }
  };
  targetIn?.addEventListener('input', updateSlaBadge);
  actualIn?.addEventListener('input', updateSlaBadge);
  updateSlaBadge();

  const correctToggle = root.querySelector<HTMLInputElement>('#qa-del-correct');
  const returnWrap = root.querySelector<HTMLElement>('#qa-del-return-wrap');
  correctToggle?.addEventListener('change', () => {
    returnWrap?.classList.toggle('hidden', correctToggle.checked);
  });

  const delForm = root.querySelector<HTMLFormElement>('#qa-delivery-form');
  delForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(delForm);
    const targetMinutes = Math.max(1, Number(fd.get('targetMinutes') ?? 45));
    const actualMinutes = Math.max(1, Number(fd.get('actualMinutes') ?? 30));
    const saleIdRaw = String(fd.get('saleId') ?? '');
    const correctPartFirstTime = fd.get('correctPartFirstTime') === 'on';
    const now = new Date();
    const dispatched = new Date(now.getTime() - actualMinutes * 60_000);

    await db.deliveries.add({
      saleId: saleIdRaw ? Number(saleIdRaw) : undefined,
      clientId: Number(fd.get('clientId')),
      courierName: String(fd.get('courierName') ?? DEMO_COURIERS[0]),
      dispatchedAt: dispatched.toISOString(),
      deliveredAt: now.toISOString(),
      targetMinutes,
      actualMinutes,
      isDelayed: actualMinutes > targetMinutes,
      correctPartFirstTime,
      returnReason: correctPartFirstTime ? undefined : String(fd.get('returnReason') ?? '').trim(),
    });
    closeQuickAction();
    await refreshDataset();
    showToast(
      actualMinutes > targetMinutes
        ? 'Entrega registrada (ATRASADA vs SLA).'
        : 'Entrega registrada no prazo!',
      actualMinutes > targetMinutes ? 'info' : 'success',
    );
  });
}
