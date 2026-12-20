import Dexie, { type EntityTable } from 'dexie';
import type {
  CallRecord,
  CashControl,
  Client,
  DailyHuddle,
  DatasetSnapshot,
  Delivery,
  Goal,
  Quote,
  Sale,
} from '../core/types';

/**
 * Banco IndexedDB offline-first do AZ-COMMAND.
 * Nota: campos booleanos (hasCrossSell, isDelayed, correctPartFirstTime) não são
 * indexados diretamente pois o IndexedDB não aceita boolean como chave de índice.
 */
export class AzCommandDB extends Dexie {
  clients!: EntityTable<Client, 'id'>;
  sales!: EntityTable<Sale, 'id'>;
  quotes!: EntityTable<Quote, 'id'>;
  calls!: EntityTable<CallRecord, 'id'>;
  deliveries!: EntityTable<Delivery, 'id'>;
  goals!: EntityTable<Goal, 'id'>;
  dailyHuddles!: EntityTable<DailyHuddle, 'id'>;
  cashControl!: EntityTable<CashControl, 'id'>;

  constructor() {
    super('AzCommandDB');

    this.version(1).stores({
      clients: '++id, name, region, tier, status, [tier+status], [region+status], createdAt',
      sales:
        '++id, clientId, sellerName, date, channel, campaignTag, paymentMethod, quoteId, [clientId+date], [sellerName+date], [channel+date]',
      quotes:
        '++id, clientId, sellerName, date, channel, status, lossReason, [clientId+date], [status+date], [sellerName+date]',
      calls: '++id, clientId, date, type, outcome, nextActionDate, [clientId+date], [type+date]',
      deliveries:
        '++id, saleId, clientId, courierName, dispatchedAt, deliveredAt, [clientId+dispatchedAt], [courierName+dispatchedAt]',
      goals: '++id, period, scope, targetName, [period+scope], [period+scope+targetName]',
      dailyHuddles: '++id, date, shift, [date+shift]',
      cashControl: '++id, date',
    });
  }
}

export const db = new AzCommandDB();

export async function loadFullDataset(): Promise<DatasetSnapshot> {
  const [clients, sales, quotes, calls, deliveries, goals, dailyHuddles, cashControl] =
    await Promise.all([
      db.clients.toArray(),
      db.sales.toArray(),
      db.quotes.toArray(),
      db.calls.toArray(),
      db.deliveries.toArray(),
      db.goals.toArray(),
      db.dailyHuddles.toArray(),
      db.cashControl.toArray(),
    ]);

  return {
    clients,
    sales,
    quotes,
    calls,
    deliveries,
    goals,
    dailyHuddles,
    cashControl,
  };
}
