import { openClientFormModal } from '../../components/clientModal';
import { icon } from '../../components/icons';
import {
  renderDeltaBadge,
  renderEmptyState,
  renderProgressBar,
  renderStatusBadge,
  renderTierBadge,
} from '../../components/uiHelpers';
import { computeDelta } from '../../core/analytics';
import {
  addMonths,
  endOfMonth,
  isoToLocalDateStr,
  startOfMonth,
  toLocalDateStr,
} from '../../core/dates';
import { escapeHtml, formatCurrency, formatPercent } from '../../core/format';
import { exportForPlaybookJson } from '../../core/ecosystemBridge';
import { getState, navigate, openQuickAction, showToast } from '../../core/store';
import type { ClientStatus, ClientTier } from '../../core/types';

let searchQuery = '';
let tierFilter: ClientTier | 'ALL' = 'ALL';
let statusFilter: ClientStatus | 'ALL' = 'ALL';

export function renderClientsView(): string {
  const { dataset } = getState();
  const today = toLocalDateStr(new Date());
  const mStart = startOfMonth(today);
  const pmRef = addMonths(mStart, -1);
  const pmStart = startOfMonth(pmRef);
  const pmEnd = endOfMonth(pmRef);

  const monthByClient = new Map<number, number>();
  const prevByClient = new Map<number, number>();
  for (const s of dataset.sales) {
    const d = isoToLocalDateStr(s.date);
    if (d >= mStart && d <= today) {
      monthByClient.set(s.clientId, (monthByClient.get(s.clientId) ?? 0) + s.totalValue);
    } else if (d >= pmStart && d <= pmEnd) {
      prevByClient.set(s.clientId, (prevByClient.get(s.clientId) ?? 0) + s.totalValue);
    }
  }

  const q = searchQuery.trim().toLowerCase();
  const rows = dataset.clients
    .filter((c) => {
      if (tierFilter !== 'ALL' && c.tier !== tierFilter) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.contactName.toLowerCase().includes(q) &&
        !c.region.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    })
    .map((c) => {
      const mtd = monthByClient.get(c.id ?? -1) ?? 0;
      const prev = prevByClient.get(c.id ?? -1) ?? 0;
      const delta = computeDelta(mtd, prev);
      const goalPct = c.monthlyGoal > 0 ? (mtd / c.monthlyGoal) * 100 : 0;
      return { client: c, mtd, prev, delta, goalPct };
    })
    .sort((a, b) => b.mtd - a.mtd);

  return `
    <div class="space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight">Oficinas & Carteira RAC</h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)]">${dataset.clients.length} oficinas cadastradas • clique para abrir o Raio-X</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-export-playbook
            class="btn-secondary text-xs sm:text-sm"
            title="Exportar Carteira p/ AZ-PLAYBOOK (JSON)"
          >
            ${icon('bridge', 'w-4 h-4 text-orange-500')}
            <span class="hidden sm:inline">Exportar p/ AZ-PLAYBOOK</span>
            <span class="sm:hidden">Playbook</span>
          </button>
          <button type="button" data-new-client class="btn-primary">
            ${icon('plus', 'w-4 h-4')}
            <span>Nova Oficina</span>
          </button>
        </div>
      </div>

      <section class="card-surface p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div class="sm:col-span-2 relative">
          <label for="clients-search" class="sr-only">Buscar oficina</label>
          <input id="clients-search" type="search" value="${escapeHtml(searchQuery)}" placeholder="Buscar nome, contato ou bairro..." class="input-field pl-9" />
          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">${icon('search', 'w-4 h-4')}</span>
        </div>
        <select id="clients-tier" class="input-field" aria-label="Filtrar curva">
          <option value="ALL" ${tierFilter === 'ALL' ? 'selected' : ''}>Todas as Curvas</option>
          <option value="A" ${tierFilter === 'A' ? 'selected' : ''}>Curva A</option>
          <option value="B" ${tierFilter === 'B' ? 'selected' : ''}>Curva B</option>
          <option value="C" ${tierFilter === 'C' ? 'selected' : ''}>Curva C</option>
        </select>
        <select id="clients-status" class="input-field" aria-label="Filtrar status">
          <option value="ALL" ${statusFilter === 'ALL' ? 'selected' : ''}>Todos os Status</option>
          <option value="ATIVO" ${statusFilter === 'ATIVO' ? 'selected' : ''}>Ativo</option>
          <option value="EM_QUEDA" ${statusFilter === 'EM_QUEDA' ? 'selected' : ''}>Em Queda</option>
          <option value="RAC_INATIVO" ${statusFilter === 'RAC_INATIVO' ? 'selected' : ''}>RAC Inativo</option>
          <option value="PROSPECT" ${statusFilter === 'PROSPECT' ? 'selected' : ''}>Prospect</option>
        </select>
      </section>

      ${
        rows.length === 0
          ? renderEmptyState(
              'Nenhuma oficina encontrada',
              'Ajuste os filtros de busca ou cadastre uma nova oficina PJ.',
              `<button type="button" data-new-client class="btn-primary">${icon('plus', 'w-4 h-4')} Cadastrar Oficina</button>`,
            )
          : `
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          ${rows
            .map(({ client, mtd, delta, goalPct }) => {
              const tone = goalPct >= 100 ? 'ok' : goalPct >= 65 ? 'orange' : 'danger';
              return `
              <article class="card-surface p-4 flex flex-col justify-between gap-3 hover:border-orange-500/50 transition-colors">
                <div class="space-y-2">
                  <div class="flex items-start justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                      ${renderTierBadge(client.tier)}
                      <div class="min-w-0">
                        <h2 class="text-base font-bold truncate">${escapeHtml(client.name)}</h2>
                        <p class="text-xs text-[var(--text-muted)] truncate">${escapeHtml(client.contactName)} • ${escapeHtml(client.region)}</p>
                      </div>
                    </div>
                    ${renderStatusBadge(client.status)}
                  </div>

                  <div class="pt-1 space-y-1.5">
                    <div class="flex items-baseline justify-between gap-2">
                      <span class="text-xs text-[var(--text-muted)]">Mês atual</span>
                      <span class="text-lg font-extrabold tabular-nums">${formatCurrency(mtd)}</span>
                    </div>
                    ${renderProgressBar(goalPct, tone)}
                    <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)] tabular-nums">
                      <span>Meta: ${formatCurrency(client.monthlyGoal)} (${formatPercent(goalPct, 0)})</span>
                      ${renderDeltaBadge(delta, { unit: 'currency' })}
                    </div>
                  </div>
                </div>

                <div class="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button type="button" data-open-xray="${client.id ?? ''}" class="btn-primary flex-1 text-xs">
                    ${icon('activity', 'w-4 h-4')}
                    <span>Raio-X</span>
                  </button>
                  <button type="button" data-quick-call-client="${client.id ?? ''}" class="btn-secondary px-3" title="Registrar ligação" aria-label="Registrar ligação para ${escapeHtml(client.name)}">
                    ${icon('phone', 'w-4 h-4')}
                  </button>
                  <button type="button" data-edit-client="${client.id ?? ''}" class="btn-secondary px-3" title="Editar oficina" aria-label="Editar ${escapeHtml(client.name)}">
                    ${icon('settings', 'w-4 h-4')}
                  </button>
                </div>
              </article>
            `;
            })
            .join('')}
        </div>
      `
      }
    </div>
  `;
}

export function bindClientsView(root: HTMLElement, rerender: () => void): void {
  const { dataset } = getState();

  root.querySelectorAll<HTMLButtonElement>('[data-export-playbook]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = exportForPlaybookJson(getState().dataset);
      showToast(`Carteira exportada p/ AZ-PLAYBOOK (${res.clientsCount} oficinas): ${res.filename}`);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-new-client]').forEach((btn) => {
    btn.addEventListener('click', () => openClientFormModal(null));
  });

  const searchInput = root.querySelector<HTMLInputElement>('#clients-search');
  searchInput?.addEventListener('input', () => {
    searchQuery = searchInput.value;
    rerender();
    const restored = document.getElementById('clients-search') as HTMLInputElement | null;
    if (restored) {
      restored.focus();
      restored.setSelectionRange(restored.value.length, restored.value.length);
    }
  });

  root.querySelector<HTMLSelectElement>('#clients-tier')?.addEventListener('change', (ev) => {
    tierFilter = (ev.target as HTMLSelectElement).value as ClientTier | 'ALL';
    rerender();
  });

  root.querySelector<HTMLSelectElement>('#clients-status')?.addEventListener('change', (ev) => {
    statusFilter = (ev.target as HTMLSelectElement).value as ClientStatus | 'ALL';
    rerender();
  });

  root.querySelectorAll<HTMLButtonElement>('[data-open-xray]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset['openXray']);
      if (Number.isFinite(id) && id > 0) navigate('client-xray', { clientId: id });
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-quick-call-client]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset['quickCallClient']);
      openQuickAction('call', Number.isFinite(id) ? id : null);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-edit-client]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset['editClient']);
      const target = dataset.clients.find((c) => c.id === id) ?? null;
      if (target) openClientFormModal(target);
    });
  });
}
