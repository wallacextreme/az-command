import { countActiveFilters, getUniqueOptions } from '../core/analytics';
import { escapeHtml } from '../core/format';
import { getState, resetFilters, setFilters } from '../core/store';
import type {
  ClientStatus,
  ClientTier,
  CompMode,
  GlobalFilters,
  PeriodPreset,
  SalesChannel,
  TriStateFilter,
} from '../core/types';
import { icon } from './icons';

let mobileDrawerOpen = false;
let clientSearchText = '';

const PERIOD_OPTIONS: Array<{ value: PeriodPreset; label: string }> = [
  { value: 'TODAY', label: 'Hoje' },
  { value: 'YESTERDAY', label: 'Ontem' },
  { value: 'LAST_7', label: 'Últimos 7 dias' },
  { value: 'THIS_MONTH', label: 'Mês Atual' },
  { value: 'PREV_MONTH', label: 'Mês Anterior' },
  { value: 'QUARTER', label: 'Trimestre' },
  { value: 'YEAR', label: 'Ano' },
  { value: 'CUSTOM', label: 'Personalizado' },
];

const COMP_OPTIONS: Array<{ value: CompMode; label: string }> = [
  { value: 'PREVIOUS_PERIOD', label: 'vs Per. Anterior' },
  { value: 'PREVIOUS_YEAR', label: 'vs Ano Anterior' },
  { value: 'OFF', label: 'Sem Comp' },
];

function renderControlsGrid(prefix: string): string {
  const { filters, dataset } = getState();
  const options = getUniqueOptions(dataset);
  const selectedClient = filters.clientId
    ? dataset.clients.find((c) => c.id === filters.clientId)
    : undefined;
  const searchVal = selectedClient ? selectedClient.name : clientSearchText;

  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
      <div class="space-y-1">
        <label for="${prefix}-period" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Período</label>
        <select id="${prefix}-period" data-filter-key="period" class="input-field text-sm">
          ${PERIOD_OPTIONS.map(
            (o) => `<option value="${o.value}" ${filters.period === o.value ? 'selected' : ''}>${o.label}</option>`,
          ).join('')}
        </select>
      </div>

      <div class="space-y-1">
        <label for="${prefix}-comp" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Comparação (Comps)</label>
        <select id="${prefix}-comp" data-filter-key="compMode" class="input-field text-sm">
          ${COMP_OPTIONS.map(
            (o) => `<option value="${o.value}" ${filters.compMode === o.value ? 'selected' : ''}>${o.label}</option>`,
          ).join('')}
        </select>
      </div>

      ${
        filters.period === 'CUSTOM'
          ? `
        <div class="space-y-1">
          <label for="${prefix}-start" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Data Início</label>
          <input id="${prefix}-start" type="date" data-filter-key="customStart" value="${escapeHtml(filters.customStart)}" class="input-field text-sm" />
        </div>
        <div class="space-y-1">
          <label for="${prefix}-end" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Data Fim</label>
          <input id="${prefix}-end" type="date" data-filter-key="customEnd" value="${escapeHtml(filters.customEnd)}" class="input-field text-sm" />
        </div>
      `
          : ''
      }

      <div class="space-y-1 relative">
        <label for="${prefix}-client" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Oficina / Cliente PJ</label>
        <div class="relative">
          <input
            id="${prefix}-client"
            type="text"
            autocomplete="off"
            data-client-search="${prefix}"
            value="${escapeHtml(searchVal)}"
            placeholder="Todas as oficinas..."
            class="input-field pr-9 text-sm"
          />
          ${
            filters.clientId !== null
              ? `<button type="button" data-clear-client-filter class="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]" aria-label="Limpar oficina">${icon('close', 'w-4 h-4')}</button>`
              : `<span class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">${icon('search', 'w-4 h-4')}</span>`
          }
        </div>
        <div id="${prefix}-client-suggestions" class="hidden absolute z-40 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl"></div>
      </div>

      <div class="space-y-1">
        <label for="${prefix}-tier" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Curva / Tier</label>
        <select id="${prefix}-tier" data-filter-key="tier" class="input-field text-sm">
          <option value="ALL" ${filters.tier === 'ALL' ? 'selected' : ''}>Todas</option>
          <option value="A" ${filters.tier === 'A' ? 'selected' : ''}>Curva A</option>
          <option value="B" ${filters.tier === 'B' ? 'selected' : ''}>Curva B</option>
          <option value="C" ${filters.tier === 'C' ? 'selected' : ''}>Curva C</option>
        </select>
      </div>

      <div class="space-y-1">
        <label for="${prefix}-status" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Status da Oficina</label>
        <select id="${prefix}-status" data-filter-key="status" class="input-field text-sm">
          <option value="ALL" ${filters.status === 'ALL' ? 'selected' : ''}>Todos</option>
          <option value="ATIVO" ${filters.status === 'ATIVO' ? 'selected' : ''}>Ativo</option>
          <option value="EM_QUEDA" ${filters.status === 'EM_QUEDA' ? 'selected' : ''}>Em Queda</option>
          <option value="RAC_INATIVO" ${filters.status === 'RAC_INATIVO' ? 'selected' : ''}>RAC Inativo</option>
          <option value="PROSPECT" ${filters.status === 'PROSPECT' ? 'selected' : ''}>Prospect</option>
        </select>
      </div>

      <div class="space-y-1">
        <label for="${prefix}-seller" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Vendedor</label>
        <select id="${prefix}-seller" data-filter-key="sellerName" class="input-field text-sm">
          <option value="">Todos</option>
          ${options.sellers
            .map(
              (s) =>
                `<option value="${escapeHtml(s)}" ${filters.sellerName === s ? 'selected' : ''}>${escapeHtml(s)}</option>`,
            )
            .join('')}
        </select>
      </div>

      <div class="space-y-1">
        <label for="${prefix}-channel" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Canal</label>
        <select id="${prefix}-channel" data-filter-key="channel" class="input-field text-sm">
          <option value="ALL" ${filters.channel === 'ALL' ? 'selected' : ''}>Todos</option>
          <option value="WHATSAPP" ${filters.channel === 'WHATSAPP' ? 'selected' : ''}>WhatsApp</option>
          <option value="TELEFONE" ${filters.channel === 'TELEFONE' ? 'selected' : ''}>Telefone</option>
          <option value="BALCAO" ${filters.channel === 'BALCAO' ? 'selected' : ''}>Balcão</option>
          <option value="EXTERNO" ${filters.channel === 'EXTERNO' ? 'selected' : ''}>Externo</option>
        </select>
      </div>

      <div class="space-y-1">
        <label for="${prefix}-campaign" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Campanha</label>
        <select id="${prefix}-campaign" data-filter-key="campaignTag" class="input-field text-sm">
          <option value="">Todas</option>
          ${options.campaigns
            .map(
              (c) =>
                `<option value="${escapeHtml(c)}" ${filters.campaignTag === c ? 'selected' : ''}>${escapeHtml(c)}</option>`,
            )
            .join('')}
        </select>
      </div>

      <div class="space-y-1">
        <label for="${prefix}-courier" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Motoboy</label>
        <select id="${prefix}-courier" data-filter-key="courierName" class="input-field text-sm">
          <option value="">Todos</option>
          ${options.couriers
            .map(
              (m) =>
                `<option value="${escapeHtml(m)}" ${filters.courierName === m ? 'selected' : ''}>${escapeHtml(m)}</option>`,
            )
            .join('')}
        </select>
      </div>

      <div class="space-y-1">
        <label for="${prefix}-cross" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Venda Agregada</label>
        <select id="${prefix}-cross" data-filter-key="onlyCrossSell" class="input-field text-sm">
          <option value="ALL" ${filters.onlyCrossSell === 'ALL' ? 'selected' : ''}>Todos</option>
          <option value="YES" ${filters.onlyCrossSell === 'YES' ? 'selected' : ''}>Somente Sim</option>
          <option value="NO" ${filters.onlyCrossSell === 'NO' ? 'selected' : ''}>Somente Não</option>
        </select>
      </div>

      <div class="space-y-1">
        <label for="${prefix}-delay" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Entregas Atrasadas</label>
        <select id="${prefix}-delay" data-filter-key="onlyDelayedDeliveries" class="input-field text-sm">
          <option value="ALL" ${filters.onlyDelayedDeliveries === 'ALL' ? 'selected' : ''}>Todas</option>
          <option value="YES" ${filters.onlyDelayedDeliveries === 'YES' ? 'selected' : ''}>Somente Atrasadas</option>
          <option value="NO" ${filters.onlyDelayedDeliveries === 'NO' ? 'selected' : ''}>Somente no Prazo</option>
        </select>
      </div>

      <div class="space-y-1">
        <label for="${prefix}-wasla" class="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">WhatsApp SLA</label>
        <select id="${prefix}-wasla" data-filter-key="onlyWhatsappOutOfSla" class="input-field text-sm">
          <option value="ALL" ${filters.onlyWhatsappOutOfSla === 'ALL' ? 'selected' : ''}>Todos</option>
          <option value="YES" ${filters.onlyWhatsappOutOfSla === 'YES' ? 'selected' : ''}>Fora do SLA</option>
          <option value="NO" ${filters.onlyWhatsappOutOfSla === 'NO' ? 'selected' : ''}>Dentro do SLA</option>
        </select>
      </div>
    </div>
  `;
}

export function renderFilterBar(): string {
  const { filters } = getState();
  const activeCount = countActiveFilters(filters);
  const periodLabel = PERIOD_OPTIONS.find((p) => p.value === filters.period)?.label ?? filters.period;
  const compLabel = COMP_OPTIONS.find((c) => c.value === filters.compMode)?.label ?? '';

  return `
    <section class="card-surface p-3 sm:p-4" aria-label="Filtros globais">
      <!-- Barra compacta mobile -->
      <div class="flex items-center justify-between gap-2 lg:hidden">
        <div class="flex items-center gap-2 min-w-0 flex-wrap">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-orange-500/15 text-orange-600 dark:text-orange-300 border border-orange-500/30">
            ${icon('calendar', 'w-3.5 h-3.5')}
            ${escapeHtml(periodLabel)}
          </span>
          ${
            filters.compMode !== 'OFF'
              ? `<span class="px-2 py-1 rounded-md text-[11px] font-medium bg-[var(--bg-elevated)] text-[var(--text-secondary)]">${escapeHtml(compLabel)}</span>`
              : ''
          }
          ${
            activeCount > 0
              ? `<span class="px-2 py-1 rounded-md text-[11px] font-bold bg-orange-500 text-white">${activeCount} filtro${activeCount > 1 ? 's' : ''}</span>`
              : ''
          }
        </div>
        <button type="button" data-open-filter-drawer class="btn-secondary shrink-0 px-3">
          ${icon('sliders', 'w-4 h-4')}
          <span>Filtros</span>
        </button>
      </div>

      <!-- Grade completa desktop -->
      <div class="hidden lg:block space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            ${icon('filter', 'w-4 h-4 text-orange-500')}
            <span class="text-sm font-semibold text-[var(--text-primary)]">Filtros Globais Combináveis</span>
            ${
              activeCount > 0
                ? `<span class="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-500 text-white">${activeCount} ativo${activeCount > 1 ? 's' : ''}</span>`
                : ''
            }
          </div>
          ${
            activeCount > 0 || filters.period !== 'THIS_MONTH' || filters.compMode !== 'PREVIOUS_PERIOD'
              ? `<button type="button" data-reset-filters class="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-1 cursor-pointer">${icon('reset', 'w-3.5 h-3.5')} Limpar filtros</button>`
              : ''
          }
        </div>
        ${renderControlsGrid('desk')}
      </div>
    </section>

    ${
      mobileDrawerOpen
        ? `
      <div class="fixed inset-0 z-[70] lg:hidden flex flex-col justify-end bg-black/60 backdrop-blur-[2px]" data-close-filter-backdrop>
        <div class="bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] rounded-t-2xl max-h-[88dvh] flex flex-col animate-slide-up">
          <div class="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
            <div class="flex items-center gap-2">
              ${icon('sliders', 'w-5 h-5 text-orange-500')}
              <h2 class="text-base font-bold">Filtros & Comparação</h2>
            </div>
            <button type="button" data-close-filter-drawer class="tap-target flex items-center justify-center rounded-lg hover:bg-[var(--bg-elevated)]" aria-label="Fechar filtros">
              ${icon('close', 'w-5 h-5')}
            </button>
          </div>
          <div class="p-4 overflow-y-auto flex-1">
            ${renderControlsGrid('mob')}
          </div>
          <div class="p-4 border-t border-[var(--border-subtle)] flex gap-2 pb-safe">
            <button type="button" data-reset-filters class="btn-secondary flex-1">Limpar</button>
            <button type="button" data-close-filter-drawer class="btn-primary flex-1">Aplicar</button>
          </div>
        </div>
      </div>
    `
        : ''
    }
  `;
}

function updateClientSuggestions(prefix: string, query: string): void {
  const box = document.getElementById(`${prefix}-client-suggestions`);
  if (!box) return;
  const { dataset } = getState();
  const q = query.trim().toLowerCase();
  const matches = dataset.clients
    .filter((c) => !q || c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q))
    .slice(0, 8);

  if (matches.length === 0) {
    box.innerHTML = `<div class="px-3 py-2.5 text-xs text-[var(--text-muted)]">Nenhuma oficina encontrada.</div>`;
    box.classList.remove('hidden');
    return;
  }

  box.innerHTML = matches
    .map(
      (c) => `
      <button
        type="button"
        data-pick-client-id="${c.id ?? ''}"
        class="w-full text-left px-3 py-2.5 min-h-[44px] hover:bg-[var(--bg-elevated)] flex items-center justify-between gap-2 border-b last:border-b-0 border-[var(--border-subtle)]"
      >
        <div class="min-w-0">
          <p class="text-sm font-semibold truncate">${escapeHtml(c.name)}</p>
          <p class="text-[11px] text-[var(--text-muted)] truncate">${escapeHtml(c.region)} • Curva ${c.tier}</p>
        </div>
        <span class="text-[10px] font-bold uppercase text-orange-500">Selecionar</span>
      </button>
    `,
    )
    .join('');
  box.classList.remove('hidden');

  box.querySelectorAll<HTMLButtonElement>('[data-pick-client-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset['pickClientId']);
      if (Number.isFinite(id) && id > 0) {
        clientSearchText = '';
        setFilters({ clientId: id });
      }
    });
  });
}

export function bindFilterBar(container: HTMLElement, rerender: () => void): void {
  container.querySelectorAll<HTMLElement>('[data-open-filter-drawer]').forEach((el) => {
    el.addEventListener('click', () => {
      mobileDrawerOpen = true;
      rerender();
    });
  });

  container.querySelectorAll<HTMLElement>('[data-close-filter-drawer]').forEach((el) => {
    el.addEventListener('click', () => {
      mobileDrawerOpen = false;
      rerender();
    });
  });

  container.querySelectorAll<HTMLElement>('[data-close-filter-backdrop]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      if (ev.target === el) {
        mobileDrawerOpen = false;
        rerender();
      }
    });
  });

  container.querySelectorAll<HTMLElement>('[data-reset-filters]').forEach((el) => {
    el.addEventListener('click', () => {
      clientSearchText = '';
      mobileDrawerOpen = false;
      resetFilters();
    });
  });

  container.querySelectorAll<HTMLElement>('[data-clear-client-filter]').forEach((el) => {
    el.addEventListener('click', () => {
      clientSearchText = '';
      setFilters({ clientId: null });
    });
  });

  container.querySelectorAll<HTMLSelectElement | HTMLInputElement>('[data-filter-key]').forEach((el) => {
    el.addEventListener('change', () => {
      const key = el.dataset['filterKey'] as keyof GlobalFilters | undefined;
      if (!key) return;
      const val = el.value;
      switch (key) {
        case 'period':
          setFilters({ period: val as PeriodPreset });
          break;
        case 'compMode':
          setFilters({ compMode: val as CompMode });
          break;
        case 'tier':
          setFilters({ tier: val as ClientTier | 'ALL' });
          break;
        case 'status':
          setFilters({ status: val as ClientStatus | 'ALL' });
          break;
        case 'channel':
          setFilters({ channel: val as SalesChannel | 'ALL' });
          break;
        case 'onlyCrossSell':
          setFilters({ onlyCrossSell: val as TriStateFilter });
          break;
        case 'onlyDelayedDeliveries':
          setFilters({ onlyDelayedDeliveries: val as TriStateFilter });
          break;
        case 'onlyWhatsappOutOfSla':
          setFilters({ onlyWhatsappOutOfSla: val as TriStateFilter });
          break;
        case 'customStart':
          setFilters({ customStart: val });
          break;
        case 'customEnd':
          setFilters({ customEnd: val });
          break;
        case 'sellerName':
          setFilters({ sellerName: val });
          break;
        case 'campaignTag':
          setFilters({ campaignTag: val });
          break;
        case 'courierName':
          setFilters({ courierName: val });
          break;
      }
    });
  });

  container.querySelectorAll<HTMLInputElement>('[data-client-search]').forEach((input) => {
    const prefix = input.dataset['clientSearch'] ?? 'desk';
    input.addEventListener('focus', () => updateClientSuggestions(prefix, input.value));
    input.addEventListener('input', () => {
      clientSearchText = input.value;
      updateClientSuggestions(prefix, input.value);
    });
    input.addEventListener('blur', () => {
      window.setTimeout(() => {
        const box = document.getElementById(`${prefix}-client-suggestions`);
        box?.classList.add('hidden');
      }, 180);
    });
  });
}
