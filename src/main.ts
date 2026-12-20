import './styles/main.css';
import { registerSW } from 'virtual:pwa-register';
import {
  applyThemeClass,
  getState,
  refreshDataset,
  setOnlineStatus,
  showToast,
  subscribe,
} from './core/store';
import { ensureInitialSeed } from './db/seed';
import { renderApp } from './ui/shell';

async function bootstrap(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) return;

  applyThemeClass(getState().theme);

  // Registrar Service Worker para funcionamento 100% offline
  registerSW({
    immediate: true,
    onOfflineReady() {
      showToast('AZ-COMMAND pronto para uso offline!', 'info');
    },
  });

  window.addEventListener('online', () => setOnlineStatus(true));
  window.addEventListener('offline', () => setOnlineStatus(false));

  // Assinar mudanças reativas de estado
  subscribe(() => renderApp(root));

  // Splash rápido enquanto abre o IndexedDB
  root.innerHTML = `
    <div class="min-h-dvh flex flex-col items-center justify-center gap-3 bg-[var(--bg-app)] text-[var(--text-primary)]">
      <img src="./favicon.svg" alt="AZ-COMMAND" class="w-14 h-14 rounded-2xl" />
      <p class="font-extrabold text-lg tracking-tight">AZ-COMMAND</p>
      <p class="text-xs text-[var(--text-muted)]">Carregando banco offline...</p>
    </div>
  `;

  try {
    await ensureInitialSeed();
    await refreshDataset();
  } catch (err) {
    console.error('Erro ao inicializar AZ-COMMAND:', err);
    root.innerHTML = `
      <div class="min-h-dvh flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p class="text-lg font-bold text-red-500">Erro ao abrir banco local (IndexedDB)</p>
        <p class="text-sm text-[var(--text-muted)]">Verifique se o modo privado não bloqueia armazenamento local.</p>
      </div>
    `;
  }
}

void bootstrap();
