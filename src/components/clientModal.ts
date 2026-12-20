import { toLocalDateStr } from '../core/dates';
import { escapeHtml } from '../core/format';
import { refreshDataset, showToast } from '../core/store';
import type { Client, ClientStatus, ClientTier } from '../core/types';
import { db } from '../db/schema';
import { icon } from './icons';

export function openClientFormModal(existing: Client | null = null): void {
  const existingModal = document.getElementById('az-client-modal');
  existingModal?.remove();

  const wrap = document.createElement('div');
  wrap.id = 'az-client-modal';
  wrap.className =
    'fixed inset-0 z-[85] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px]';
  wrap.innerHTML = `
    <div class="w-full sm:max-w-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-t-2xl sm:rounded-2xl max-h-[92dvh] flex flex-col animate-slide-up shadow-2xl">
      <div class="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
        <h2 class="text-base font-bold">${existing ? 'Editar Oficina PJ' : 'Nova Oficina / Cliente PJ'}</h2>
        <button type="button" data-cm-close class="tap-target flex items-center justify-center rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer" aria-label="Fechar modal">
          ${icon('close', 'w-5 h-5')}
        </button>
      </div>
      <form id="az-client-form" class="p-4 space-y-3.5 overflow-y-auto flex-1 pb-safe">
        <div>
          <label for="cm-name" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Nome Fantasia *</label>
          <input id="cm-name" name="name" required value="${escapeHtml(existing?.name ?? '')}" placeholder="Ex.: Auto Center Modelo" class="input-field" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="cm-contact" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Mecânico / Comprador *</label>
            <input id="cm-contact" name="contactName" required value="${escapeHtml(existing?.contactName ?? '')}" placeholder="Nome do contato" class="input-field" />
          </div>
          <div>
            <label for="cm-phone" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">WhatsApp *</label>
            <input id="cm-phone" name="phoneWhatsApp" required value="${escapeHtml(existing?.phoneWhatsApp ?? '')}" placeholder="11999999999" class="input-field" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label for="cm-region" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Bairro / Corredor *</label>
            <input id="cm-region" name="region" required value="${escapeHtml(existing?.region ?? '')}" placeholder="Centro" class="input-field" />
          </div>
          <div>
            <label for="cm-tier" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Curva / Tier</label>
            <select id="cm-tier" name="tier" class="input-field">
              <option value="A" ${existing?.tier === 'A' ? 'selected' : ''}>A — Estratégica</option>
              <option value="B" ${!existing || existing.tier === 'B' ? 'selected' : ''}>B — Intermediária</option>
              <option value="C" ${existing?.tier === 'C' ? 'selected' : ''}>C — Base</option>
            </select>
          </div>
          <div>
            <label for="cm-status" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Status</label>
            <select id="cm-status" name="status" class="input-field">
              <option value="ATIVO" ${!existing || existing.status === 'ATIVO' ? 'selected' : ''}>Ativo</option>
              <option value="EM_QUEDA" ${existing?.status === 'EM_QUEDA' ? 'selected' : ''}>Em Queda</option>
              <option value="RAC_INATIVO" ${existing?.status === 'RAC_INATIVO' ? 'selected' : ''}>RAC Inativo</option>
              <option value="PROSPECT" ${existing?.status === 'PROSPECT' ? 'selected' : ''}>Prospect</option>
            </select>
          </div>
        </div>
        <div>
          <label for="cm-goal" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Meta Mensal da Conta (R$)</label>
          <input id="cm-goal" name="monthlyGoal" type="number" step="50" min="0" value="${existing?.monthlyGoal ?? 5000}" class="input-field tabular-nums" />
        </div>
        <div>
          <label for="cm-notes" class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Observações</label>
          <textarea id="cm-notes" name="notes" rows="2" placeholder="Preferências de entrega, linhas que mais compra..." class="input-field">${escapeHtml(existing?.notes ?? '')}</textarea>
        </div>
        <button type="submit" class="btn-primary w-full">${icon('check', 'w-5 h-5')} ${existing ? 'Salvar Alterações' : 'Cadastrar Oficina'}</button>
      </form>
    </div>
  `;

  document.body.appendChild(wrap);

  const close = () => wrap.remove();
  wrap.addEventListener('click', (ev) => {
    if (ev.target === wrap) close();
  });
  wrap.querySelector('[data-cm-close]')?.addEventListener('click', close);

  const form = wrap.querySelector<HTMLFormElement>('#az-client-form');
  form?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(form);
    const payload: Omit<Client, 'id'> = {
      name: String(fd.get('name') ?? '').trim(),
      contactName: String(fd.get('contactName') ?? '').trim(),
      phoneWhatsApp: String(fd.get('phoneWhatsApp') ?? '').trim(),
      region: String(fd.get('region') ?? '').trim(),
      tier: String(fd.get('tier') ?? 'B') as ClientTier,
      status: String(fd.get('status') ?? 'ATIVO') as ClientStatus,
      monthlyGoal: Math.max(0, Number(fd.get('monthlyGoal') ?? 0)),
      notes: String(fd.get('notes') ?? '').trim(),
      createdAt: existing?.createdAt ?? toLocalDateStr(new Date()),
      racActionPlan: existing?.racActionPlan,
      racDueDate: existing?.racDueDate,
    };

    if (existing?.id !== undefined) {
      await db.clients.update(existing.id, payload);
      showToast('Oficina atualizada!');
    } else {
      await db.clients.add(payload);
      showToast('Oficina cadastrada!');
    }
    close();
    await refreshDataset();
  });
}
