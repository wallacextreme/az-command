import type { BackupPayload, DatasetSnapshot } from '../core/types';
import { toLocalDateStr } from '../core/dates';
import { db, loadFullDataset } from './schema';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isArrayField(obj: Record<string, unknown>, key: keyof DatasetSnapshot): boolean {
  return Array.isArray(obj[key]);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportBackupJson(): Promise<{ filename: string; totalRecords: number }> {
  const data = await loadFullDataset();
  const payload: BackupPayload = {
    app: 'AZ-COMMAND',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
  const json = JSON.stringify(payload, null, 2);
  const filename = `az-command-backup-${toLocalDateStr(new Date())}.json`;
  triggerDownload(new Blob([json], { type: 'application/json;charset=utf-8' }), filename);

  const totalRecords =
    data.clients.length +
    data.sales.length +
    data.quotes.length +
    data.calls.length +
    data.deliveries.length +
    data.goals.length +
    data.dailyHuddles.length +
    data.cashControl.length;

  return { filename, totalRecords };
}

export async function importBackupJson(rawText: string): Promise<number> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Arquivo JSON inválido ou corrompido.');
  }

  if (!isRecord(parsed) || parsed['app'] !== 'AZ-COMMAND' || !isRecord(parsed['data'])) {
    throw new Error('Formato de backup não reconhecido (esperado backup AZ-COMMAND v1).');
  }

  const rawData = parsed['data'];
  const requiredKeys: ReadonlyArray<keyof DatasetSnapshot> = [
    'clients',
    'sales',
    'quotes',
    'calls',
    'deliveries',
    'goals',
    'dailyHuddles',
    'cashControl',
  ];

  for (const key of requiredKeys) {
    if (!isArrayField(rawData, key)) {
      throw new Error(`Seção "${key}" ausente ou inválida no arquivo de backup.`);
    }
  }

  const snapshot = rawData as unknown as DatasetSnapshot;

  await db.transaction(
    'rw',
    [
      db.clients,
      db.sales,
      db.quotes,
      db.calls,
      db.deliveries,
      db.goals,
      db.dailyHuddles,
      db.cashControl,
    ],
    async () => {
      await Promise.all([
        db.clients.clear(),
        db.sales.clear(),
        db.quotes.clear(),
        db.calls.clear(),
        db.deliveries.clear(),
        db.goals.clear(),
        db.dailyHuddles.clear(),
        db.cashControl.clear(),
      ]);

      await Promise.all([
        db.clients.bulkPut(snapshot.clients),
        db.sales.bulkPut(snapshot.sales),
        db.quotes.bulkPut(snapshot.quotes),
        db.calls.bulkPut(snapshot.calls),
        db.deliveries.bulkPut(snapshot.deliveries),
        db.goals.bulkPut(snapshot.goals),
        db.dailyHuddles.bulkPut(snapshot.dailyHuddles),
        db.cashControl.bulkPut(snapshot.cashControl),
      ]);
    },
  );

  localStorage.removeItem('az_command_user_cleared');

  return (
    snapshot.clients.length +
    snapshot.sales.length +
    snapshot.quotes.length +
    snapshot.calls.length +
    snapshot.deliveries.length +
    snapshot.goals.length +
    snapshot.dailyHuddles.length +
    snapshot.cashControl.length
  );
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean>>,
): void {
  const lines = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map((row) => row.map(escapeCsvCell).join(';')),
  ];
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  triggerDownload(new Blob([csvContent], { type: 'text/csv;charset=utf-8' }), filename);
}
