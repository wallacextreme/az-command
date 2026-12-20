import type { CompMode, DateRange, PeriodPreset } from './types';
import { formatDateBr } from './format';

export function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toLocalIsoWithTime(ymd: string, hour: number, minute: number): string {
  const dt = parseLocalDate(ymd);
  dt.setHours(hour, minute, 0, 0);
  return dt.toISOString();
}

export function parseLocalDate(ymd: string): Date {
  const datePart = ymd.slice(0, 10);
  const parts = datePart.split('-');
  const y = Number(parts[0] ?? 2025);
  const m = Number(parts[1] ?? 1);
  const d = Number(parts[2] ?? 1);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function isoToLocalDateStr(iso: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(0, 10);
  return toLocalDateStr(dt);
}

export function addDays(ymd: string, delta: number): string {
  const dt = parseLocalDate(ymd);
  dt.setDate(dt.getDate() + delta);
  return toLocalDateStr(dt);
}

export function addMonths(ymd: string, delta: number): string {
  const dt = parseLocalDate(ymd);
  const day = dt.getDate();
  dt.setDate(1);
  dt.setMonth(dt.getMonth() + delta);
  const lastDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  dt.setDate(Math.min(day, lastDay));
  return toLocalDateStr(dt);
}

export function startOfMonth(ymd: string): string {
  return `${ymd.slice(0, 7)}-01`;
}

export function endOfMonth(ymd: string): string {
  const dt = parseLocalDate(startOfMonth(ymd));
  const last = new Date(dt.getFullYear(), dt.getMonth() + 1, 0);
  return toLocalDateStr(last);
}

export function getDaysInMonth(yearMonth: string): number {
  const [yStr, mStr] = yearMonth.split('-');
  const y = Number(yStr ?? 2025);
  const m = Number(mStr ?? 1);
  return new Date(y, m, 0).getDate();
}

export function getYearMonth(ymd: string): string {
  return ymd.slice(0, 7);
}

export function diffDaysInclusive(startYmd: string, endYmd: string): number {
  const s = parseLocalDate(startYmd);
  const e = parseLocalDate(endYmd);
  const msPerDay = 86_400_000;
  return Math.max(1, Math.round((e.getTime() - s.getTime()) / msPerDay) + 1);
}

export function isInDateRange(isoOrYmd: string, range: DateRange): boolean {
  const ymd = isoToLocalDateStr(isoOrYmd);
  return ymd >= range.start && ymd <= range.end;
}

export function resolveDateRange(
  preset: PeriodPreset,
  customStart: string,
  customEnd: string,
  now: Date = new Date(),
): DateRange {
  const today = toLocalDateStr(now);
  let start = today;
  let end = today;
  let label = 'Hoje';

  switch (preset) {
    case 'TODAY':
      start = today;
      end = today;
      label = 'Hoje';
      break;
    case 'YESTERDAY': {
      const y = addDays(today, -1);
      start = y;
      end = y;
      label = 'Ontem';
      break;
    }
    case 'LAST_7':
      start = addDays(today, -6);
      end = today;
      label = 'Últimos 7 dias';
      break;
    case 'THIS_MONTH':
      start = startOfMonth(today);
      end = today;
      label = 'Mês Atual';
      break;
    case 'PREV_MONTH': {
      const prevRef = addMonths(startOfMonth(today), -1);
      start = startOfMonth(prevRef);
      end = endOfMonth(prevRef);
      label = 'Mês Anterior';
      break;
    }
    case 'QUARTER': {
      const monthIdx = now.getMonth();
      const qStartMonth = Math.floor(monthIdx / 3) * 3;
      const qStart = new Date(now.getFullYear(), qStartMonth, 1);
      start = toLocalDateStr(qStart);
      end = today;
      label = `Trimestre ${Math.floor(monthIdx / 3) + 1}`;
      break;
    }
    case 'YEAR':
      start = `${now.getFullYear()}-01-01`;
      end = today;
      label = `Ano ${now.getFullYear()}`;
      break;
    case 'CUSTOM': {
      const s = customStart || addDays(today, -6);
      const e = customEnd || today;
      if (s <= e) {
        start = s;
        end = e;
      } else {
        start = e;
        end = s;
      }
      label = `${formatDateBr(start)} – ${formatDateBr(end)}`;
      break;
    }
  }

  return {
    start,
    end,
    label,
    daysCount: diffDaysInclusive(start, end),
  };
}

export function resolveComparisonRange(range: DateRange, compMode: CompMode): DateRange | null {
  if (compMode === 'OFF') return null;

  if (compMode === 'PREVIOUS_YEAR') {
    const start = addMonths(range.start, -12);
    const end = addMonths(range.end, -12);
    return {
      start,
      end,
      label: `Ano Ant. (${formatDateBr(start)} – ${formatDateBr(end)})`,
      daysCount: diffDaysInclusive(start, end),
    };
  }

  // PREVIOUS_PERIOD: período imediatamente anterior de mesma duração
  const end = addDays(range.start, -1);
  const start = addDays(end, -(range.daysCount - 1));
  return {
    start,
    end,
    label: `Per. Ant. (${formatDateBr(start)} – ${formatDateBr(end)})`,
    daysCount: range.daysCount,
  };
}

export function getMonthShortLabel(yearMonth: string): string {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const [yStr, mStr] = yearMonth.split('-');
  const mIdx = Math.max(0, Math.min(11, Number(mStr ?? 1) - 1));
  const yShort = (yStr ?? '').slice(-2);
  return `${months[mIdx] ?? 'Mês'}/${yShort}`;
}

export function eachDateInRange(start: string, end: string): string[] {
  const result: string[] = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 400) {
    result.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return result;
}
