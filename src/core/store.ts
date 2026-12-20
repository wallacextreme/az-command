import { loadFullDataset } from '../db/schema';
import { addDays, toLocalDateStr } from './dates';
import { getPlaybookUrl, savePlaybookUrl } from './ecosystemBridge';
import type {
  AppRoute,
  DatasetSnapshot,
  GlobalFilters,
  OperationsTab,
  ThemeMode,
} from './types';

const FILTERS_STORAGE_KEY = 'az_command_filters_v1';
const THEME_STORAGE_KEY = 'az_command_theme_v1';

export type QuickActionTab = 'sale' | 'quote' | 'call' | 'delivery';

export interface AppState {
  currentRoute: AppRoute;
  selectedClientId: number | null;
  operationsTab: OperationsTab;
  filters: GlobalFilters;
  theme: ThemeMode;
  playbookUrl: string;
  dataset: DatasetSnapshot;
  isOnline: boolean;
  isReady: boolean;
  quickActionOpen: boolean;
  quickActionTab: QuickActionTab;
  quickActionClientId: number | null;
}

export function createDefaultFilters(now: Date = new Date()): GlobalFilters {
  const today = toLocalDateStr(now);
  return {
    period: 'THIS_MONTH',
    customStart: addDays(today, -6),
    customEnd: today,
    compMode: 'PREVIOUS_PERIOD',
    clientId: null,
    tier: 'ALL',
    status: 'ALL',
    sellerName: '',
    channel: 'ALL',
    campaignTag: '',
    courierName: '',
    onlyCrossSell: 'ALL',
    onlyDelayedDeliveries: 'ALL',
    onlyWhatsappOutOfSla: 'ALL',
  };
}

function loadSavedFilters(): GlobalFilters {
  const defaults = createDefaultFilters();
  try {
    const raw = localStorage.getItem(FILTERS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GlobalFilters>;
    return {
      ...defaults,
      ...parsed,
    };
  } catch {
    return defaults;
  }
}

function loadSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignorar
  }
  return 'dark';
}

function emptyDataset(): DatasetSnapshot {
  return {
    clients: [],
    sales: [],
    quotes: [],
    calls: [],
    deliveries: [],
    goals: [],
    dailyHuddles: [],
    cashControl: [],
  };
}

type Listener = (state: AppState) => void;

const listeners = new Set<Listener>();

const state: AppState = {
  currentRoute: 'dashboard',
  selectedClientId: null,
  operationsTab: 'sales',
  filters: loadSavedFilters(),
  theme: loadSavedTheme(),
  playbookUrl: getPlaybookUrl(),
  dataset: emptyDataset(),
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  isReady: false,
  quickActionOpen: false,
  quickActionTab: 'sale',
  quickActionClientId: null,
};

function notify(): void {
  for (const listener of listeners) {
    listener(state);
  }
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getState(): AppState {
  return state;
}

export function applyThemeClass(theme: ThemeMode): void {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const meta = document.getElementById('meta-theme-color');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#0F1115' : '#F1F5F9');
  }
}

export function setTheme(theme: ThemeMode): void {
  state.theme = theme;
  applyThemeClass(theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignorar
  }
  notify();
}

export function toggleTheme(): void {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
}

export function setPlaybookUrl(rawUrl: string): string {
  const saved = savePlaybookUrl(rawUrl);
  state.playbookUrl = saved;
  notify();
  return saved;
}

export function navigate(
  route: AppRoute,
  options?: { clientId?: number | null; operationsTab?: OperationsTab },
): void {
  state.currentRoute = route;
  if (options?.clientId !== undefined) {
    state.selectedClientId = options.clientId;
  }
  if (options?.operationsTab !== undefined) {
    state.operationsTab = options.operationsTab;
  }
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  notify();
}

export function setOperationsTab(tab: OperationsTab): void {
  state.operationsTab = tab;
  notify();
}

export function setFilters(patch: Partial<GlobalFilters>): void {
  state.filters = {
    ...state.filters,
    ...patch,
  };
  try {
    localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(state.filters));
  } catch {
    // ignorar
  }
  notify();
}

export function resetFilters(): void {
  state.filters = createDefaultFilters();
  try {
    localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(state.filters));
  } catch {
    // ignorar
  }
  notify();
}

export function openQuickAction(tab: QuickActionTab = 'sale', clientId: number | null = null): void {
  state.quickActionOpen = true;
  state.quickActionTab = tab;
  state.quickActionClientId = clientId;
  notify();
}

export function closeQuickAction(): void {
  state.quickActionOpen = false;
  notify();
}

export function setOnlineStatus(online: boolean): void {
  if (state.isOnline === online) return;
  state.isOnline = online;
  notify();
}

export async function refreshDataset(): Promise<void> {
  state.dataset = await loadFullDataset();
  state.isReady = true;
  notify();
}

export type ToastType = 'success' | 'error' | 'info';

export function showToast(message: string, type: ToastType = 'success'): void {
  let container = document.getElementById('az-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'az-toast-container';
    container.className =
      'fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[90] flex flex-col gap-2 pointer-events-none';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  const colorCls =
    type === 'success'
      ? 'border-emerald-500/60 bg-emerald-950/95 text-emerald-100'
      : type === 'error'
        ? 'border-red-500/60 bg-red-950/95 text-red-100'
        : 'border-orange-500/60 bg-slate-900/95 text-slate-100';

  toast.className = `pointer-events-auto rounded-lg border px-4 py-3 text-sm font-medium shadow-lg animate-slide-up ${colorCls}`;
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  container.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 200ms ease';
    window.setTimeout(() => toast.remove(), 220);
  }, 3200);
}
