import { icon } from '../../components/icons';
import { computeDailyHuddleSummary } from '../../core/analytics';
import { escapeHtml, formatCurrency, formatDateBr } from '../../core/format';
import { getState, refreshDataset, showToast } from '../../core/store';
import type { HuddleShift } from '../../core/types';
import { db } from '../../db/schema';

export function renderHuddleView(): string {
  const { dataset } = getState();
  const auto = computeDailyHuddleSummary(dataset);
  const history = [...dataset.dailyHuddles].sort((a, b) => b.date.localeCompare(a.date));

  return `
    <div class="space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight">Alinhamento Diário (Meio/Fim do Dia)</h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)]">Resumo automático pronto para enviar à equipe ou gerência</p>
        </div>
        <button type="button" data-copy-huddle class="btn-primary">
          ${icon('copy', 'w-4 h-4')}
          <span>Copiar Resumo</span>
        </button>
      </div>

      <!-- Cards do Dia -->
      <section class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Faturado Hoje</p>
          <p class="text-xl font-extrabold tabular-nums mt-0.5 text-orange-500">${formatCurrency(auto.revenueSoFar)}</p>
          <p class="text-[11px] text-[var(--text-muted)] tabular-nums">Meta dia: ${formatCurrency(auto.dailyGoal)}</p>
        </div>
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Falta para Meta</p>
          <p class="text-xl font-extrabold tabular-nums mt-0.5 ${auto.gapToGoal === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}">${auto.gapToGoal === 0 ? 'BATIDA!' : formatCurrency(auto.gapToGoal)}</p>
        </div>
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Orç. Abertos</p>
          <p class="text-xl font-extrabold tabular-nums mt-0.5">${auto.openQuotesCount}</p>
          <p class="text-[11px] text-[var(--text-muted)] tabular-nums">${formatCurrency(auto.openQuotesValue)}</p>
        </div>
        <div class="card-surface p-3.5">
          <p class="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Atrasos / 10/10</p>
          <p class="text-base font-extrabold tabular-nums mt-1">
            <span class="${auto.delayedDeliveriesCount > 0 ? 'text-red-500' : 'text-emerald-500'}">${auto.delayedDeliveriesCount} atrasos</span>
            • ${auto.callsToday}/${auto.callsGoal}
          </p>
        </div>
      </section>

      <!-- Texto Pronto para Compartilhar -->
      <section class="card-surface p-4 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-base font-bold">Resumo Pronto para WhatsApp</h2>
          <button type="button" data-copy-huddle class="text-xs font-bold text-orange-500 hover:underline flex items-center gap-1 cursor-pointer">
            ${icon('copy', 'w-3.5 h-3.5')} Copiar
          </button>
        </div>
        <pre id="huddle-share-text" class="rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] p-3 text-xs sm:text-sm whitespace-pre-wrap font-mono text-[var(--text-primary)]">${escapeHtml(auto.shareText)}</pre>
      </section>

      <!-- Formulário para Salvar Alinhamento -->
      <section class="card-surface p-4 space-y-3">
        <h2 class="text-base font-bold">Registrar Alinhamento & Plano RAC</h2>
        <form id="huddle-form" class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="hd-shift" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Turno</label>
              <select id="hd-shift" name="shift" class="input-field">
                <option value="MEIO_DIA">Meio do Dia</option>
                <option value="FIM_DIA">Fim do Dia</option>
              </select>
            </div>
            <div>
              <label for="hd-priority" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Oficinas prioritárias (separadas por vírgula)</label>
              <input id="hd-priority" name="priorityClients" value="${escapeHtml(auto.priorityClientsPending.join(', '))}" class="input-field" />
            </div>
          </div>
          <div>
            <label for="hd-blockers" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Travamentos / Gargalos</label>
            <textarea id="hd-blockers" name="blockers" rows="2" placeholder="Falta de estoque, motoboy atrasado, preço concorrente..." class="input-field"></textarea>
          </div>
          <div>
            <label for="hd-plan" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Plano de Ação</label>
            <textarea id="hd-plan" name="actionPlan" rows="2" placeholder="Ações concretas para fechar o turno..." class="input-field"></textarea>
          </div>
          <button type="submit" class="btn-primary">${icon('check', 'w-4 h-4')} Salvar Alinhamento</button>
        </form>
      </section>

      <!-- Histórico -->
      <section class="card-surface p-4 space-y-3">
        <h2 class="text-base font-bold">Histórico de Alinhamentos</h2>
        ${
          history.length === 0
            ? `<p class="text-sm text-[var(--text-muted)]">Nenhum alinhamento salvo ainda.</p>`
            : `<div class="space-y-2.5">
              ${history
                .slice(0, 15)
                .map(
                  (h) => `
                <article class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1.5">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span class="font-bold text-sm">${formatDateBr(h.date)} — ${h.shift === 'MEIO_DIA' ? 'Meio do Dia' : 'Fim do Dia'}</span>
                    <span class="tabular-nums font-semibold">Faturado: ${formatCurrency(h.revenueSoFar)} | Gap: ${formatCurrency(h.gapToGoal)}</span>
                  </div>
                  ${h.priorityClients.length > 0 ? `<p class="text-xs"><strong class="text-[var(--text-muted)]">Prioridades:</strong> ${escapeHtml(h.priorityClients.join(', '))}</p>` : ''}
                  ${h.blockers ? `<p class="text-xs"><strong class="text-[var(--text-muted)]">Gargalos:</strong> ${escapeHtml(h.blockers)}</p>` : ''}
                  ${h.actionPlan ? `<p class="text-xs"><strong class="text-[var(--text-muted)]">Plano:</strong> ${escapeHtml(h.actionPlan)}</p>` : ''}
                </article>
              `,
                )
                .join('')}
            </div>`
        }
      </section>
    </div>
  `;
}

export function bindHuddleView(root: HTMLElement): void {
  const { dataset } = getState();
  const auto = computeDailyHuddleSummary(dataset);

  root.querySelectorAll<HTMLButtonElement>('[data-copy-huddle]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(auto.shareText);
        showToast('Resumo copiado para a área de transferência!');
      } catch {
        const pre = document.getElementById('huddle-share-text');
        if (pre) {
          const range = document.createRange();
          range.selectNodeContents(pre);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
        }
        showToast('Texto selecionado. Pressione Ctrl+C / Copiar.', 'info');
      }
    });
  });

  const form = root.querySelector<HTMLFormElement>('#huddle-form');
  form?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(form);
    const priorityList = String(fd.get('priorityClients') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await db.dailyHuddles.add({
      date: auto.date,
      shift: String(fd.get('shift') ?? 'MEIO_DIA') as HuddleShift,
      revenueSoFar: auto.revenueSoFar,
      gapToGoal: auto.gapToGoal,
      priorityClients: priorityList,
      blockers: String(fd.get('blockers') ?? '').trim(),
      actionPlan: String(fd.get('actionPlan') ?? '').trim(),
    });
    await refreshDataset();
    showToast('Alinhamento salvo!');
  });
}
