import {
  STATUS_LABELS,
  escapeHtml,
  formatCurrency,
  formatPercent,
} from '../core/format';
import type { ClientStatus, ClientTier, DeltaMetric } from '../core/types';
import { icon } from './icons';

export function renderStatusBadge(status: ClientStatus): string {
  const cls =
    status === 'ATIVO'
      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
      : status === 'EM_QUEDA'
        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35'
        : status === 'RAC_INATIVO'
          ? 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/35'
          : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
  return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cls}">${escapeHtml(STATUS_LABELS[status])}</span>`;
}

export function renderTierBadge(tier: ClientTier): string {
  const cls =
    tier === 'A'
      ? 'bg-orange-500/20 text-orange-700 dark:text-orange-300 border-orange-500/40'
      : tier === 'B'
        ? 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30'
        : 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-400 border-zinc-500/30';
  return `<span class="inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold border ${cls}">${tier}</span>`;
}

export function renderDeltaBadge(
  delta: DeltaMetric | null,
  options?: {
    unit?: 'currency' | 'pp' | 'min';
    invertGood?: boolean;
    label?: string;
  },
): string {
  if (!delta) return '';
  const unit = options?.unit ?? 'currency';
  const invertGood = options?.invertGood ?? false;
  const isZero = Math.abs(delta.diff) < 0.01;
  const isPositive = delta.diff > 0;
  const isGood = invertGood ? !isPositive : isPositive;

  const colorCls = isZero
    ? 'text-[var(--text-muted)] bg-[var(--bg-elevated)]'
    : isGood
      ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/12'
      : 'text-red-700 dark:text-red-400 bg-red-500/12';

  const arrow = isZero ? icon('minus', 'w-3.5 h-3.5') : isPositive ? icon('up', 'w-3.5 h-3.5') : icon('down', 'w-3.5 h-3.5');

  const sign = delta.diff > 0 ? '+' : '';
  let text = '';
  if (unit === 'currency') {
    const pctStr = delta.pct === null ? 'novo' : `${sign}${formatPercent(delta.pct, 1)}`;
    text = `${pctStr} (${sign}${formatCurrency(delta.diff)})`;
  } else if (unit === 'pp') {
    text = `${sign}${delta.diff.toFixed(1).replace('.', ',')} p.p.`;
  } else {
    text = `${sign}${delta.diff.toFixed(1).replace('.', ',')} min`;
  }

  return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${colorCls}" title="${escapeHtml(options?.label ?? 'Comparativo com período selecionado')}">${arrow}<span>${escapeHtml(text)}</span></span>`;
}

export function renderProgressBar(pct: number, tone: 'ok' | 'warn' | 'danger' | 'orange' = 'orange'): string {
  const clamped = Math.max(0, Math.min(100, pct));
  const barCls =
    tone === 'ok'
      ? 'bg-emerald-500'
      : tone === 'warn'
        ? 'bg-amber-500'
        : tone === 'danger'
          ? 'bg-red-500'
          : 'bg-orange-500';
  return `
    <div class="w-full h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden" role="progressbar" aria-valuenow="${Math.round(clamped)}" aria-valuemin="0" aria-valuemax="100">
      <div class="h-full rounded-full transition-all duration-300 ${barCls}" style="width: ${clamped.toFixed(1)}%"></div>
    </div>
  `;
}

export function renderEmptyState(title: string, message: string, actionHtml = ''): string {
  return `
    <div class="card-surface p-8 text-center flex flex-col items-center justify-center gap-3" role="status">
      <div class="w-12 h-12 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] flex items-center justify-center">
        ${icon('database', 'w-6 h-6')}
      </div>
      <div class="space-y-1 max-w-sm">
        <h3 class="text-base font-semibold text-[var(--text-primary)]">${escapeHtml(title)}</h3>
        <p class="text-sm text-[var(--text-muted)]">${escapeHtml(message)}</p>
      </div>
      ${actionHtml}
    </div>
  `;
}
