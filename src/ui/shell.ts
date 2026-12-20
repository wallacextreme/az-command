import { destroyAllCharts } from '../components/charts';
import { icon, type IconName } from '../components/icons';
import { bindQuickActionModal, renderQuickActionModal } from '../components/quickActionModal';
import {
  getState,
  navigate,
  openQuickAction,
  toggleTheme,
} from '../core/store';
import { escapeHtml } from '../core/format';
import type { AppRoute } from '../core/types';
import { bindCashView, renderCashView } from './views/cashView';
import { bindClientsView, renderClientsView } from './views/clientsView';
import { bindClientXRayView, renderClientXRayView } from './views/clientXRayView';
import { bindDashboardView, renderDashboardView } from './views/dashboardView';
import { bindHuddleView, renderHuddleView } from './views/huddleView';
import { bindOperationsView, renderOperationsView } from './views/operationsView';
import { bindSettingsView, renderSettingsView } from './views/settingsView';

interface NavItem {
  route: AppRoute;
  label: string;
  shortLabel: string;
  ico: IconName;
}

const DESKTOP_NAV: NavItem[] = [
  { route: 'dashboard', label: 'Dashboard', shortLabel: 'Painel', ico: 'dashboard' },
  { route: 'clients', label: 'Oficinas & RAC', shortLabel: 'Oficinas', ico: 'clients' },
  { route: 'operations', label: 'Operação', shortLabel: 'Operação', ico: 'operations' },
  { route: 'huddle', label: 'Alinhamento', shortLabel: 'Alinhar', ico: 'huddle' },
  { route: 'cash', label: 'Caixa Comercial', shortLabel: 'Caixa', ico: 'cash' },
  { route: 'settings', label: 'Metas & Backup', shortLabel: 'Ajustes', ico: 'settings' },
];

const MOBILE_NAV: NavItem[] = [
  { route: 'dashboard', label: 'Painel', shortLabel: 'Painel', ico: 'dashboard' },
  { route: 'clients', label: 'Oficinas', shortLabel: 'Oficinas', ico: 'clients' },
  { route: 'operations', label: 'Operação', shortLabel: 'Operação', ico: 'operations' },
  { route: 'cash', label: 'Caixa', shortLabel: 'Caixa', ico: 'cash' },
  { route: 'settings', label: 'Ajustes', shortLabel: 'Ajustes', ico: 'settings' },
];

function isRouteActive(itemRoute: AppRoute, current: AppRoute): boolean {
  if (itemRoute === 'clients' && current === 'client-xray') return true;
  return itemRoute === current;
}

function renderActiveView(): string {
  switch (getState().currentRoute) {
    case 'dashboard':
      return renderDashboardView();
    case 'clients':
      return renderClientsView();
    case 'client-xray':
      return renderClientXRayView();
    case 'operations':
      return renderOperationsView();
    case 'huddle':
      return renderHuddleView();
    case 'cash':
      return renderCashView();
    case 'settings':
      return renderSettingsView();
  }
}

export function renderApp(root: HTMLElement): void {
  const state = getState();
  destroyAllCharts();

  root.innerHTML = `
    <div class="min-h-dvh flex bg-[var(--bg-app)] text-[var(--text-primary)]">
      <!-- Sidebar Desktop -->
      <aside class="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] z-30">
        <div class="h-16 px-4 flex items-center gap-3 border-b border-[var(--border-subtle)]">
          <img src="./favicon.svg" alt="AZ-COMMAND" class="w-9 h-9 rounded-lg" />
          <div class="min-w-0">
            <p class="font-extrabold text-base tracking-tight leading-tight">AZ-COMMAND</p>
            <p class="text-[11px] font-medium text-[var(--text-muted)] truncate">B2B Autopeças • Offline</p>
          </div>
        </div>

        <nav class="flex-1 p-3 space-y-1" aria-label="Navegação principal">
          ${DESKTOP_NAV.map((item) => {
            const active = isRouteActive(item.route, state.currentRoute);
            return `
              <button
                type="button"
                data-nav="${item.route}"
                class="w-full min-h-[44px] px-3 py-2.5 rounded-lg flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-orange-500 text-white'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }"
              >
                ${icon(item.ico, 'w-5 h-5')}
                <span>${item.label}</span>
              </button>
            `;
          }).join('')}
        </nav>

        <div class="p-3 border-t border-[var(--border-subtle)] space-y-2">
          ${
            state.playbookUrl
              ? `
            <a
              href="${escapeHtml(state.playbookUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-secondary w-full text-xs"
              title="Abrir AZ-PLAYBOOK em nova aba"
            >
              ${icon('externalLink', 'w-4 h-4 text-orange-500')}
              <span>Abrir AZ-PLAYBOOK</span>
            </a>
          `
              : ''
          }
          <button type="button" data-open-qa class="btn-primary w-full">
            ${icon('plus', 'w-5 h-5')}
            <span>Ação Rápida</span>
          </button>
          <div class="flex items-center justify-between px-2 py-1 text-[11px] text-[var(--text-muted)]">
            <span class="inline-flex items-center gap-1.5 font-semibold ${state.isOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}">
              ${icon(state.isOnline ? 'wifi' : 'wifiOff', 'w-3.5 h-3.5')}
              ${state.isOnline ? 'Online' : 'Offline'}
            </span>
            <button type="button" data-toggle-theme class="p-1.5 rounded-md hover:bg-[var(--bg-elevated)] cursor-pointer text-[var(--text-primary)]" aria-label="Alternar tema escuro ou claro">
              ${icon(state.theme === 'dark' ? 'sun' : 'moon', 'w-4 h-4')}
            </button>
          </div>
        </div>
      </aside>

      <!-- Coluna Principal -->
      <div class="flex-1 flex flex-col min-w-0 lg:pl-64">
        <!-- Header Mobile -->
        <header class="lg:hidden sticky top-0 z-30 h-14 px-3 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
          <div class="flex items-center gap-2 min-w-0">
            <img src="./favicon.svg" alt="AZ-COMMAND" class="w-8 h-8 rounded-lg" />
            <div class="min-w-0">
              <p class="font-extrabold text-sm leading-tight tracking-tight">AZ-COMMAND</p>
              <p class="text-[10px] font-semibold ${state.isOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}">
                ${state.isOnline ? '● Online • Offline-ready' : '● Modo Offline'}
              </p>
            </div>
          </div>
          <div class="flex items-center gap-1">
            ${
              state.playbookUrl
                ? `
              <a
                href="${escapeHtml(state.playbookUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="min-h-[44px] px-2 flex items-center gap-1 rounded-lg hover:bg-[var(--bg-elevated)] text-[11px] font-bold text-orange-500"
                aria-label="Abrir AZ-PLAYBOOK"
                title="Abrir AZ-PLAYBOOK"
              >
                ${icon('externalLink', 'w-4 h-4')}
                <span class="hidden sm:inline">Playbook</span>
              </a>
            `
                : ''
            }
            <button type="button" data-nav="huddle" class="tap-target flex items-center justify-center rounded-lg hover:bg-[var(--bg-elevated)]" aria-label="Alinhamento diário">
              ${icon('huddle', 'w-5 h-5 text-orange-500')}
            </button>
            <button type="button" data-toggle-theme class="tap-target flex items-center justify-center rounded-lg hover:bg-[var(--bg-elevated)]" aria-label="Alternar tema escuro ou claro">
              ${icon(state.theme === 'dark' ? 'sun' : 'moon', 'w-5 h-5')}
            </button>
          </div>
        </header>

        <!-- Conteúdo -->
        <main class="flex-1 p-3 sm:p-5 lg:p-6 pb-28 lg:pb-10 max-w-[1440px] w-full mx-auto">
          ${renderActiveView()}
        </main>
      </div>

      <!-- Botão Flutuante (FAB +) -->
      <button
        type="button"
        data-open-qa
        aria-label="Lançamento rápido"
        class="fixed right-4 bottom-20 lg:bottom-6 lg:right-6 z-40 w-14 h-14 rounded-full bg-orange-500 hover:bg-orange-400 text-white shadow-xl shadow-orange-500/30 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
      >
        ${icon('plus', 'w-7 h-7')}
      </button>

      <!-- Bottom Nav Mobile -->
      <nav class="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/98 backdrop-blur pb-safe" aria-label="Navegação inferior">
        <div class="grid grid-cols-5">
          ${MOBILE_NAV.map((item) => {
            const active = isRouteActive(item.route, state.currentRoute);
            return `
              <button
                type="button"
                data-nav="${item.route}"
                class="min-h-[58px] py-1.5 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
                  active ? 'text-orange-500' : 'text-[var(--text-muted)]'
                }"
              >
                ${icon(item.ico, 'w-5 h-5')}
                <span>${item.shortLabel}</span>
              </button>
            `;
          }).join('')}
        </div>
      </nav>
    </div>

    ${renderQuickActionModal()}
  `;

  // Bind global navigation & shell actions
  root.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const route = btn.dataset['nav'] as AppRoute | undefined;
      if (route) navigate(route);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-toggle-theme]').forEach((btn) => {
    btn.addEventListener('click', () => toggleTheme());
  });

  root.querySelectorAll<HTMLButtonElement>('[data-open-qa]').forEach((btn) => {
    btn.addEventListener('click', () => openQuickAction('sale'));
  });

  const rerender = () => renderApp(root);

  // Bind active view
  switch (state.currentRoute) {
    case 'dashboard':
      bindDashboardView(root, rerender);
      break;
    case 'clients':
      bindClientsView(root, rerender);
      break;
    case 'client-xray':
      bindClientXRayView(root, rerender);
      break;
    case 'operations':
      bindOperationsView(root, rerender);
      break;
    case 'huddle':
      bindHuddleView(root);
      break;
    case 'cash':
      bindCashView(root);
      break;
    case 'settings':
      bindSettingsView(root);
      break;
  }

  // Bind quick action modal if open
  if (state.quickActionOpen) {
    bindQuickActionModal(root);
  }
}
