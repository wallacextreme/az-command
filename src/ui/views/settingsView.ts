import { icon } from '../../components/icons';
import { getYearMonth, toLocalDateStr } from '../../core/dates';
import {
  ECOSYSTEM_SCHEMA_VERSION,
  exportForPlaybookJson,
  importFromPlaybookJson,
} from '../../core/ecosystemBridge';
import { escapeHtml, formatCurrency } from '../../core/format';
import { getState, refreshDataset, setPlaybookUrl, showToast } from '../../core/store';
import type { GoalScope } from '../../core/types';
import { exportBackupJson, importBackupJson } from '../../db/backup';
import { db } from '../../db/schema';
import { clearAllData, seedDemoData } from '../../db/seed';

export function renderSettingsView(): string {
  const { dataset, isOnline, playbookUrl } = getState();
  const currentYm = getYearMonth(toLocalDateStr(new Date()));
  const storeGoal = dataset.goals.find((g) => g.scope === 'LOJA' && g.period === currentYm);
  const allGoals = [...dataset.goals].sort(
    (a, b) => b.period.localeCompare(a.period) || a.scope.localeCompare(b.scope),
  );
  const totalRecords =
    dataset.clients.length +
    dataset.sales.length +
    dataset.quotes.length +
    dataset.calls.length +
    dataset.deliveries.length +
    dataset.goals.length +
    dataset.dailyHuddles.length +
    dataset.cashControl.length;

  return `
    <div class="space-y-4">
      <div>
        <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight">Metas, Backup & PWA</h1>
        <p class="text-xs sm:text-sm text-[var(--text-muted)]">100% gratuito, local e offline-first (IndexedDB)</p>
      </div>

      <!-- Status Offline / Banco -->
      <section class="card-surface p-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="p-2.5 rounded-xl ${isOnline ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}">
            ${icon(isOnline ? 'wifi' : 'wifiOff', 'w-5 h-5')}
          </span>
          <div>
            <p class="text-sm font-bold">${isOnline ? 'Online (cache PWA ativo)' : 'Modo Offline ativo'}</p>
            <p class="text-xs text-[var(--text-muted)]">${totalRecords} registros salvos localmente neste dispositivo</p>
          </div>
        </div>
        <div class="text-xs text-[var(--text-muted)] tabular-nums">
          ${dataset.clients.length} oficinas • ${dataset.sales.length} vendas • ${dataset.quotes.length} orç.
        </div>
      </section>

      <!-- Integração Combo: AZ-PLAYBOOK (az-ecosystem-v1) -->
      <section class="card-surface p-4 space-y-3 border-orange-500/35">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            ${icon('bridge', 'w-5 h-5 text-orange-500')}
            <div>
              <h2 class="text-base font-bold">Integração Combo — AZ-PLAYBOOK</h2>
              <p class="text-xs text-[var(--text-muted)]">Sincronização offline de mão dupla via contrato <code class="px-1 py-0.5 rounded bg-[var(--bg-elevated)]">${ECOSYSTEM_SCHEMA_VERSION}</code></p>
            </div>
          </div>
          ${
            playbookUrl
              ? `
            <a href="${escapeHtml(playbookUrl)}" target="_blank" rel="noopener noreferrer" class="btn-secondary text-xs">
              ${icon('externalLink', 'w-4 h-4 text-orange-500')}
              <span>Abrir AZ-PLAYBOOK</span>
            </a>
          `
              : ''
          }
        </div>

        <form id="playbook-url-form" class="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div class="flex-1">
            <label for="az-playbook-url" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">URL do AZ-PLAYBOOK (para atalho rápido no cabeçalho)</label>
            <input
              id="az-playbook-url"
              name="azPlaybookUrl"
              type="url"
              value="${escapeHtml(playbookUrl)}"
              placeholder="https://seu-usuario.github.io/az-playbook/"
              class="input-field text-sm"
            />
          </div>
          <button type="submit" class="btn-secondary shrink-0">
            ${icon('check', 'w-4 h-4')}
            <span>Salvar URL</span>
          </button>
        </form>

        <div class="flex flex-wrap gap-2.5 pt-1">
          <button type="button" data-export-playbook class="btn-primary">
            ${icon('download', 'w-4 h-4')}
            <span>Exportar Carteira p/ AZ-PLAYBOOK (JSON)</span>
          </button>
          <label class="btn-secondary cursor-pointer">
            ${icon('upload', 'w-4 h-4')}
            <span>Importar Retorno do AZ-PLAYBOOK (JSON)</span>
            <input id="import-playbook-input" type="file" accept="application/json,.json" class="sr-only" />
          </label>
        </div>
      </section>

      <!-- Backup & Portabilidade -->
      <section class="card-surface p-4 space-y-3">
        <h2 class="text-base font-bold">Backup & Portabilidade (JSON)</h2>
        <p class="text-xs text-[var(--text-muted)]">Salve uma cópia de segurança local com 1 clique ou restaure em outro celular/computador.</p>
        <div class="flex flex-wrap gap-2.5">
          <button type="button" data-export-json class="btn-primary">
            ${icon('download', 'w-4 h-4')}
            <span>Exportar Backup JSON</span>
          </button>
          <label class="btn-secondary cursor-pointer">
            ${icon('upload', 'w-4 h-4')}
            <span>Importar Backup JSON</span>
            <input id="import-json-input" type="file" accept="application/json,.json" class="sr-only" />
          </label>
        </div>
      </section>

      <!-- Dados de Demonstração -->
      <section class="card-surface p-4 space-y-3">
        <h2 class="text-base font-bold">Dados de Teste / Demonstração</h2>
        <p class="text-xs text-[var(--text-muted)]">Use para testar todos os gráficos e filtros ou limpe tudo para começar do zero com sua loja.</p>
        <div class="flex flex-wrap gap-2.5">
          <button type="button" data-seed-demo class="btn-secondary">
            ${icon('refresh', 'w-4 h-4 text-orange-500')}
            <span>Carregar Dados Demo</span>
          </button>
          <button type="button" data-clear-db class="btn-secondary border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10">
            ${icon('trash', 'w-4 h-4')}
            <span>Limpar Todos os Dados</span>
          </button>
        </div>
      </section>

      <!-- Configurar Meta da Loja / Equipe / Campanha -->
      <section class="card-surface p-4 space-y-3">
        <h2 class="text-base font-bold">Cadastrar / Atualizar Meta</h2>
        <form id="goal-form" class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label for="g-period" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Período (YYYY-MM)</label>
              <input id="g-period" name="period" type="month" value="${currentYm}" required class="input-field" />
            </div>
            <div>
              <label for="g-scope" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Escopo</label>
              <select id="g-scope" name="scope" class="input-field">
                <option value="LOJA">Loja</option>
                <option value="VENDEDOR">Vendedor</option>
                <option value="CAMPANHA">Campanha</option>
              </select>
            </div>
            <div>
              <label for="g-target" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Nome do Alvo</label>
              <input id="g-target" name="targetName" value="AZ-COMMAND Matriz" required class="input-field" />
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label for="g-rev" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Meta R$</label>
              <input id="g-rev" name="revenueGoal" type="number" step="100" value="${storeGoal?.revenueGoal ?? 145000}" class="input-field tabular-nums" />
            </div>
            <div>
              <label for="g-conv" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Conv. %</label>
              <input id="g-conv" name="conversionGoalPct" type="number" value="${storeGoal?.conversionGoalPct ?? 58}" class="input-field tabular-nums" />
            </div>
            <div>
              <label for="g-cs" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Agreg. %</label>
              <input id="g-cs" name="crossSellGoalPct" type="number" value="${storeGoal?.crossSellGoalPct ?? 40}" class="input-field tabular-nums" />
            </div>
            <div>
              <label for="g-calls" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Ligações/dia</label>
              <input id="g-calls" name="callsDailyGoal" type="number" value="${storeGoal?.callsDailyGoal ?? 10}" class="input-field tabular-nums" />
            </div>
            <div>
              <label for="g-wa" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">SLA WA (m)</label>
              <input id="g-wa" name="maxWhatsappSlaMin" type="number" value="${storeGoal?.maxWhatsappSlaMin ?? 5}" class="input-field tabular-nums" />
            </div>
            <div>
              <label for="g-del" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">SLA Ent. (m)</label>
              <input id="g-del" name="maxDeliverySlaMin" type="number" value="${storeGoal?.maxDeliverySlaMin ?? 45}" class="input-field tabular-nums" />
            </div>
          </div>

          <button type="submit" class="btn-primary">${icon('target', 'w-4 h-4')} Salvar Meta</button>
        </form>

        <div class="pt-2 divide-y divide-[var(--border-subtle)] max-h-60 overflow-y-auto">
          ${allGoals
            .map(
              (g) => `
            <div class="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span class="px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-600 dark:text-orange-300 font-bold mr-1">${g.scope}</span>
                <strong>${escapeHtml(g.targetName)}</strong>
                <span class="text-[var(--text-muted)]"> • ${escapeHtml(g.period)}</span>
              </div>
              <span class="tabular-nums font-bold">${formatCurrency(g.revenueGoal)} • Conv ${g.conversionGoalPct}% • WA ≤${g.maxWhatsappSlaMin}m</span>
            </div>
          `,
            )
            .join('')}
        </div>
      </section>

      <!-- Guia PWA -->
      <section class="card-surface p-4 space-y-2.5">
        <div class="flex items-center gap-2">
          ${icon('smartphone', 'w-5 h-5 text-orange-500')}
          <h2 class="text-base font-bold">Instalar como App no Celular (PWA)</h2>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[var(--text-secondary)]">
          <div class="rounded-lg bg-[var(--bg-elevated)] p-3 space-y-1">
            <p class="font-bold text-[var(--text-primary)]">Android (Chrome / Edge)</p>
            <p>1. Abra o AZ-COMMAND no navegador.</p>
            <p>2. Toque no menu <strong>⋮</strong> → <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</p>
          </div>
          <div class="rounded-lg bg-[var(--bg-elevated)] p-3 space-y-1">
            <p class="font-bold text-[var(--text-primary)]">iOS (Safari)</p>
            <p>1. Abra no Safari e toque em <strong>Compartilhar</strong>.</p>
            <p>2. Role e toque em <strong>Adicionar à Tela de Início</strong>.</p>
          </div>
        </div>
      </section>
    </div>
  `;
}

export function bindSettingsView(root: HTMLElement): void {
  const playbookForm = root.querySelector<HTMLFormElement>('#playbook-url-form');
  playbookForm?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fd = new FormData(playbookForm);
    try {
      const saved = setPlaybookUrl(String(fd.get('azPlaybookUrl') ?? ''));
      showToast(
        saved
          ? 'URL do AZ-PLAYBOOK salva! Atalho ativado no cabeçalho.'
          : 'Atalho do AZ-PLAYBOOK removido.',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'URL inválida.', 'error');
    }
  });

  root.querySelector('[data-export-playbook]')?.addEventListener('click', () => {
    const res = exportForPlaybookJson(getState().dataset);
    showToast(`Carteira exportada p/ AZ-PLAYBOOK (${res.clientsCount} oficinas): ${res.filename}`);
  });

  const pbInput = root.querySelector<HTMLInputElement>('#import-playbook-input');
  pbInput?.addEventListener('change', async () => {
    const file = pbInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importFromPlaybookJson(text);
      await refreshDataset();
      const parts = [
        `${res.callsAdded} ligações`,
        `${res.quotesAdded} orç.`,
        `${res.salesAdded} vendas`,
        `${res.racPlansUpdated} RAC`,
        `${res.huddlesAdded} alinh.`,
      ];
      const extra =
        res.duplicatesSkipped + res.unmatchedSkipped > 0
          ? ` (ignorados: ${res.duplicatesSkipped} dup., ${res.unmatchedSkipped} sem oficina)`
          : '';
      showToast(`Retorno AZ-PLAYBOOK importado: ${parts.join(', ')}${extra}.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erro ao importar arquivo do AZ-PLAYBOOK.',
        'error',
      );
    } finally {
      pbInput.value = '';
    }
  });

  root.querySelector('[data-export-json]')?.addEventListener('click', async () => {
    const res = await exportBackupJson();
    showToast(`Backup salvo (${res.totalRecords} registros): ${res.filename}`);
  });

  const fileInput = root.querySelector<HTMLInputElement>('#import-json-input');
  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const count = await importBackupJson(text);
      await refreshDataset();
      showToast(`Backup restaurado com sucesso (${count} registros)!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao importar backup.', 'error');
    } finally {
      fileInput.value = '';
    }
  });

  root.querySelector('[data-seed-demo]')?.addEventListener('click', async () => {
    const ok = window.confirm('Isso substituirá os dados atuais por dados de demonstração realistas. Continuar?');
    if (!ok) return;
    await seedDemoData(new Date());
    await refreshDataset();
    showToast('Dados de demonstração carregados!');
  });

  root.querySelector('[data-clear-db]')?.addEventListener('click', async () => {
    const ok = window.confirm('Atenção: todos os dados locais serão apagados permanentemente. Recomendamos exportar backup antes. Deseja limpar tudo?');
    if (!ok) return;
    await clearAllData();
    await refreshDataset();
    showToast('Banco local limpo.', 'info');
  });

  const goalForm = root.querySelector<HTMLFormElement>('#goal-form');
  goalForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(goalForm);
    const period = String(fd.get('period') ?? '').trim();
    const scope = String(fd.get('scope') ?? 'LOJA') as GoalScope;
    const targetName = String(fd.get('targetName') ?? '').trim();

    const existing = getState().dataset.goals.find(
      (g) => g.period === period && g.scope === scope && g.targetName === targetName,
    );
    const payload = {
      period,
      scope,
      targetName,
      revenueGoal: Math.max(0, Number(fd.get('revenueGoal') ?? 0)),
      conversionGoalPct: Math.max(0, Number(fd.get('conversionGoalPct') ?? 0)),
      crossSellGoalPct: Math.max(0, Number(fd.get('crossSellGoalPct') ?? 0)),
      callsDailyGoal: Math.max(1, Number(fd.get('callsDailyGoal') ?? 10)),
      maxWhatsappSlaMin: Math.max(1, Number(fd.get('maxWhatsappSlaMin') ?? 5)),
      maxDeliverySlaMin: Math.max(5, Number(fd.get('maxDeliverySlaMin') ?? 45)),
    };

    if (existing?.id !== undefined) {
      await db.goals.update(existing.id, payload);
    } else {
      await db.goals.add(payload);
    }
    await refreshDataset();
    showToast('Meta salva!');
  });
}
