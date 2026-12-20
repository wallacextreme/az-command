import { icon } from '../../components/icons';
import { isoToLocalDateStr, toLocalDateStr } from '../../core/dates';
import { escapeHtml, formatCurrency, formatDateBr } from '../../core/format';
import { getState, refreshDataset, showToast } from '../../core/store';
import { db } from '../../db/schema';

export function renderCashView(): string {
  const { dataset } = getState();
  const today = toLocalDateStr(new Date());
  const history = [...dataset.cashControl].sort((a, b) => b.date.localeCompare(a.date));

  const latest = history.find((c) => c.date === today) ?? {
    date: today,
    openingBalance: 650,
    cashIn: 0,
    pixIn: 0,
    cardIn: 0,
    invoicedIn: 0,
    withdrawals: 0,
    closingBalance: 650,
    divergenceValue: 0,
    notes: '',
  };

  return `
    <div class="space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight">Caixa Comercial</h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)]">Conferência rápida de abertura, entradas, sangrias e divergência</p>
        </div>
        <button type="button" data-pull-today-sales class="btn-secondary">
          ${icon('refresh', 'w-4 h-4 text-orange-500')}
          <span>Puxar Vendas do Dia</span>
        </button>
      </div>

      <section class="card-surface p-4 space-y-4">
        <form id="cash-form" class="space-y-4">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label for="cc-date" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Data</label>
              <input id="cc-date" name="date" type="date" value="${escapeHtml(latest.date)}" required class="input-field" />
            </div>
            <div>
              <label for="cc-open" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Abertura (R$)</label>
              <input id="cc-open" name="openingBalance" type="number" step="0.01" value="${latest.openingBalance.toFixed(2)}" class="input-field tabular-nums" />
            </div>
            <div>
              <label for="cc-cash" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Dinheiro (R$)</label>
              <input id="cc-cash" name="cashIn" type="number" step="0.01" value="${latest.cashIn.toFixed(2)}" class="input-field tabular-nums" />
            </div>
            <div>
              <label for="cc-with" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Sangrias (R$)</label>
              <input id="cc-with" name="withdrawals" type="number" step="0.01" value="${latest.withdrawals.toFixed(2)}" class="input-field tabular-nums" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label for="cc-pix" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Entradas PIX (R$)</label>
              <input id="cc-pix" name="pixIn" type="number" step="0.01" value="${latest.pixIn.toFixed(2)}" class="input-field tabular-nums" />
            </div>
            <div>
              <label for="cc-card" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Entradas Cartão (R$)</label>
              <input id="cc-card" name="cardIn" type="number" step="0.01" value="${latest.cardIn.toFixed(2)}" class="input-field tabular-nums" />
            </div>
            <div>
              <label for="cc-inv" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Faturado PJ (R$)</label>
              <input id="cc-inv" name="invoicedIn" type="number" step="0.01" value="${latest.invoicedIn.toFixed(2)}" class="input-field tabular-nums" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <div>
              <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Saldo Dinheiro Esperado</p>
              <p id="cc-expected-label" class="text-xl font-extrabold tabular-nums mt-0.5">R$ 0,00</p>
            </div>
            <div>
              <label for="cc-close" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Saldo Contado no Fechamento (R$)</label>
              <input id="cc-close" name="closingBalance" type="number" step="0.01" value="${latest.closingBalance.toFixed(2)}" class="input-field tabular-nums font-bold" />
            </div>
            <div>
              <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Divergência</p>
              <p id="cc-div-label" class="text-xl font-extrabold tabular-nums mt-0.5">R$ 0,00</p>
            </div>
          </div>

          <div>
            <label for="cc-notes" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Observações da Conferência</label>
            <textarea id="cc-notes" name="notes" rows="2" placeholder="Ex.: Sangria para troca de combustível motoboy..." class="input-field">${escapeHtml(latest.notes)}</textarea>
          </div>

          <button type="submit" class="btn-primary w-full sm:w-auto">${icon('check', 'w-4 h-4')} Salvar Fechamento de Caixa</button>
        </form>
      </section>

      <section class="card-surface p-4 space-y-3">
        <h2 class="text-base font-bold">Histórico de Caixa</h2>
        ${
          history.length === 0
            ? `<p class="text-sm text-[var(--text-muted)]">Nenhum fechamento registrado.</p>`
            : `
          <div class="divide-y divide-[var(--border-subtle)]">
            ${history
              .slice(0, 15)
              .map(
                (c) => `
              <div class="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="space-y-0.5">
                  <p class="text-sm font-bold">${formatDateBr(c.date)}</p>
                  <p class="text-[var(--text-muted)] tabular-nums">
                    Din: ${formatCurrency(c.cashIn)} • PIX: ${formatCurrency(c.pixIn)} • Cart: ${formatCurrency(c.cardIn)} • Fat: ${formatCurrency(c.invoicedIn)}
                  </p>
                  ${c.notes ? `<p class="text-[var(--text-secondary)]">${escapeHtml(c.notes)}</p>` : ''}
                </div>
                <div class="text-right tabular-nums">
                  <p class="font-bold text-sm">Fecha: ${formatCurrency(c.closingBalance)}</p>
                  <p class="font-bold ${Math.abs(c.divergenceValue) < 0.01 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}">
                    Div.: ${formatCurrency(c.divergenceValue)}
                  </p>
                </div>
              </div>
            `,
              )
              .join('')}
          </div>
        `
        }
      </section>
    </div>
  `;
}

export function bindCashView(root: HTMLElement): void {
  const { dataset } = getState();
  const form = root.querySelector<HTMLFormElement>('#cash-form');
  if (!form) return;

  const num = (id: string) => Number((root.querySelector<HTMLInputElement>(id)?.value ?? '0')) || 0;
  const setVal = (id: string, val: number) => {
    const el = root.querySelector<HTMLInputElement>(id);
    if (el) el.value = val.toFixed(2);
  };

  const expectedEl = root.querySelector<HTMLElement>('#cc-expected-label');
  const divEl = root.querySelector<HTMLElement>('#cc-div-label');

  const recalc = () => {
    const expected = num('#cc-open') + num('#cc-cash') - num('#cc-with');
    const div = num('#cc-close') - expected;
    if (expectedEl) expectedEl.textContent = formatCurrency(expected);
    if (divEl) {
      divEl.textContent = formatCurrency(div);
      divEl.className = `text-xl font-extrabold tabular-nums mt-0.5 ${
        Math.abs(div) < 0.01 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
      }`;
    }
  };

  ['#cc-open', '#cc-cash', '#cc-with', '#cc-close'].forEach((id) => {
    root.querySelector(id)?.addEventListener('input', recalc);
  });
  recalc();

  root.querySelector('[data-pull-today-sales]')?.addEventListener('click', () => {
    const targetDate = root.querySelector<HTMLInputElement>('#cc-date')?.value || toLocalDateStr(new Date());
    const salesDay = dataset.sales.filter((s) => isoToLocalDateStr(s.date) === targetDate);
    let cashIn = 0;
    let pixIn = 0;
    let cardIn = 0;
    let invoicedIn = 0;
    for (const s of salesDay) {
      if (s.paymentMethod === 'DINHEIRO') cashIn += s.totalValue;
      else if (s.paymentMethod === 'PIX') pixIn += s.totalValue;
      else if (s.paymentMethod === 'CARTAO') cardIn += s.totalValue;
      else invoicedIn += s.totalValue;
    }
    setVal('#cc-cash', cashIn);
    setVal('#cc-pix', pixIn);
    setVal('#cc-card', cardIn);
    setVal('#cc-inv', invoicedIn);
    setVal('#cc-close', num('#cc-open') + cashIn - num('#cc-with'));
    recalc();
    showToast(`${salesDay.length} vendas de ${formatDateBr(targetDate)} carregadas!`);
  });

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(form);
    const date = String(fd.get('date') ?? toLocalDateStr(new Date()));
    const openingBalance = Number(fd.get('openingBalance') ?? 0);
    const cashIn = Number(fd.get('cashIn') ?? 0);
    const pixIn = Number(fd.get('pixIn') ?? 0);
    const cardIn = Number(fd.get('cardIn') ?? 0);
    const invoicedIn = Number(fd.get('invoicedIn') ?? 0);
    const withdrawals = Number(fd.get('withdrawals') ?? 0);
    const closingBalance = Number(fd.get('closingBalance') ?? 0);
    const expected = openingBalance + cashIn - withdrawals;
    const divergenceValue = Math.round((closingBalance - expected) * 100) / 100;

    const existing = dataset.cashControl.find((c) => c.date === date);
    const payload = {
      date,
      openingBalance,
      cashIn,
      pixIn,
      cardIn,
      invoicedIn,
      withdrawals,
      closingBalance,
      divergenceValue,
      notes: String(fd.get('notes') ?? '').trim(),
    };
    if (existing?.id !== undefined) {
      await db.cashControl.update(existing.id, payload);
    } else {
      await db.cashControl.add(payload);
    }
    await refreshDataset();
    showToast('Fechamento de caixa salvo!');
  });
}
