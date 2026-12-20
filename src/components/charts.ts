import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type ChartConfiguration,
  type ChartType,
} from 'chart.js';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../core/format';
import type {
  ChannelMixItem,
  ClientRankingItem,
  LossReasonItem,
  RevenueSeriesPoint,
  SellerPerformanceItem,
  ThemeMode,
} from '../core/types';

Chart.register(
  LineController,
  BarController,
  DoughnutController,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
);

const registry = new Map<string, Chart>();

export function destroyAllCharts(): void {
  for (const chart of registry.values()) {
    chart.destroy();
  }
  registry.clear();
}

function mountChart<T extends ChartType>(
  canvasId: string,
  config: ChartConfiguration<T>,
): Chart | null {
  const existing = registry.get(canvasId);
  if (existing) {
    existing.destroy();
    registry.delete(canvasId);
  }
  const el = document.getElementById(canvasId);
  if (!(el instanceof HTMLCanvasElement)) return null;
  const chart = new Chart(el, config as ChartConfiguration);
  registry.set(canvasId, chart);
  return chart;
}

function palette(theme: ThemeMode) {
  const dark = theme === 'dark';
  return {
    text: dark ? '#cbd5e1' : '#334155',
    grid: dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.1)',
    tooltipBg: dark ? '#11141a' : '#0f172a',
    tooltipText: '#f8fafc',
    orange: dark ? '#f97316' : '#ea580c',
    green: dark ? '#22c55e' : '#16a34a',
    red: dark ? '#ef4444' : '#dc2626',
    amber: dark ? '#f59e0b' : '#d97706',
    blue: dark ? '#38bdf8' : '#0284c7',
    slate: dark ? '#64748b' : '#475569',
  };
}

export function renderRevenueComparisonChart(
  canvasId: string,
  series: RevenueSeriesPoint[],
  showComp: boolean,
  theme: ThemeMode,
): void {
  const p = palette(theme);
  const datasets: ChartConfiguration<'bar' | 'line'>['data']['datasets'] = [
    {
      type: 'bar',
      label: 'Realizado',
      data: series.map((s) => s.current),
      backgroundColor: p.orange,
      borderRadius: 4,
      maxBarThickness: 28,
      order: 2,
    },
    {
      type: 'line',
      label: 'Meta',
      data: series.map((s) => s.goal),
      borderColor: p.green,
      borderWidth: 2,
      borderDash: [6, 4],
      pointRadius: 0,
      pointHoverRadius: 4,
      tension: 0.2,
      order: 1,
    },
  ];

  if (showComp) {
    datasets.push({
      type: 'line',
      label: 'Período Ant. (Comp)',
      data: series.map((s) => s.previous),
      borderColor: p.slate,
      backgroundColor: 'rgba(100,116,139,0.12)',
      borderWidth: 2,
      pointRadius: 2,
      pointHoverRadius: 5,
      tension: 0.25,
      order: 1,
    });
  }

  mountChart(canvasId, {
    type: 'bar',
    data: {
      labels: series.map((s) => s.label),
      datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: { color: p.text, boxWidth: 12, font: { size: 11, weight: 'bold' } },
        },
        tooltip: {
          backgroundColor: p.tooltipBg,
          titleColor: p.tooltipText,
          bodyColor: p.tooltipText,
          padding: 10,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label ?? ''}: ${formatCurrency(Number(ctx.parsed.y ?? 0))}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: p.text, maxRotation: 0, autoSkipPadding: 10, font: { size: 10 } },
          grid: { display: false },
        },
        y: {
          ticks: {
            color: p.text,
            font: { size: 10 },
            callback: (v) => formatCompactCurrency(Number(v)),
          },
          grid: { color: p.grid },
        },
      },
    },
  });
}

export function renderHorizontalClientChart(
  canvasId: string,
  items: ClientRankingItem[],
  mode: 'top' | 'rac',
  theme: ThemeMode,
  onSelectClient: (clientId: number) => void,
): void {
  const p = palette(theme);
  const values = mode === 'top' ? items.map((i) => i.currentRevenue) : items.map((i) => Math.abs(i.diff));
  const color = mode === 'top' ? p.green : p.red;

  mountChart(canvasId, {
    type: 'bar',
    data: {
      labels: items.map((i) => (i.name.length > 22 ? `${i.name.slice(0, 21)}…` : i.name)),
      datasets: [
        {
          label: mode === 'top' ? 'Faturamento' : 'Queda (Comp)',
          data: values,
          backgroundColor: color,
          borderRadius: 4,
          barThickness: 18,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      onClick: (_event, elements) => {
        const first = elements[0];
        if (!first) return;
        const item = items[first.index];
        if (item) onSelectClient(item.clientId);
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: p.tooltipBg,
          titleColor: p.tooltipText,
          bodyColor: p.tooltipText,
          callbacks: {
            label: (ctx) => {
              const item = items[ctx.dataIndex];
              if (!item) return '';
              if (mode === 'top') return `Faturado: ${formatCurrency(item.currentRevenue)}`;
              const pct = item.pct === null ? '' : ` (${formatPercent(item.pct, 1)})`;
              return `Queda: ${formatCurrency(item.diff)}${pct}`;
            },
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: p.text,
            font: { size: 10 },
            callback: (v) => formatCompactCurrency(Number(v)),
          },
          grid: { color: p.grid },
        },
        y: {
          ticks: { color: p.text, font: { size: 11, weight: 'bold' } },
          grid: { display: false },
        },
      },
    },
  });
}

export function renderLossReasonsDoughnut(
  canvasId: string,
  items: LossReasonItem[],
  theme: ThemeMode,
): void {
  const p = palette(theme);
  const colors = [p.red, p.amber, p.orange, p.blue, p.slate];
  mountChart(canvasId, {
    type: 'doughnut',
    data: {
      labels: items.map((i) => i.label),
      datasets: [
        {
          data: items.map((i) => i.value),
          backgroundColor: items.map((_, idx) => colors[idx % colors.length]!),
          borderWidth: 2,
          borderColor: theme === 'dark' ? '#171a21' : '#ffffff',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '58%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: p.text, boxWidth: 10, font: { size: 11 } },
        },
        tooltip: {
          backgroundColor: p.tooltipBg,
          titleColor: p.tooltipText,
          bodyColor: p.tooltipText,
          callbacks: {
            label: (ctx) => {
              const item = items[ctx.dataIndex];
              if (!item) return '';
              return `${item.label}: ${formatCurrency(item.value)} (${item.count} orç.)`;
            },
          },
        },
      },
    },
  });
}

export function renderChannelMixDoughnut(
  canvasId: string,
  items: ChannelMixItem[],
  theme: ThemeMode,
): void {
  const p = palette(theme);
  const colors = [p.green, p.blue, p.orange, p.amber];
  mountChart(canvasId, {
    type: 'doughnut',
    data: {
      labels: items.map((i) => i.label),
      datasets: [
        {
          data: items.map((i) => i.value),
          backgroundColor: items.map((_, idx) => colors[idx % colors.length]!),
          borderWidth: 2,
          borderColor: theme === 'dark' ? '#171a21' : '#ffffff',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '58%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: p.text, boxWidth: 10, font: { size: 11 } },
        },
        tooltip: {
          backgroundColor: p.tooltipBg,
          titleColor: p.tooltipText,
          bodyColor: p.tooltipText,
          callbacks: {
            label: (ctx) => {
              const item = items[ctx.dataIndex];
              if (!item) return '';
              return `${item.label}: ${formatCurrency(item.value)} (${item.count} ped.)`;
            },
          },
        },
      },
    },
  });
}

export function renderSellerPerformanceChart(
  canvasId: string,
  sellers: SellerPerformanceItem[],
  theme: ThemeMode,
): void {
  const p = palette(theme);
  mountChart(canvasId, {
    type: 'bar',
    data: {
      labels: sellers.map((s) => s.sellerName.split(' ')[0] ?? s.sellerName),
      datasets: [
        {
          label: 'Faturamento',
          data: sellers.map((s) => s.revenue),
          backgroundColor: p.orange,
          borderRadius: 4,
          maxBarThickness: 32,
        },
        {
          label: 'Meta Mês',
          data: sellers.map((s) => s.goal),
          backgroundColor: theme === 'dark' ? 'rgba(148,163,184,0.35)' : 'rgba(100,116,139,0.28)',
          borderRadius: 4,
          maxBarThickness: 32,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: { color: p.text, boxWidth: 12, font: { size: 11, weight: 'bold' } },
        },
        tooltip: {
          backgroundColor: p.tooltipBg,
          titleColor: p.tooltipText,
          bodyColor: p.tooltipText,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label ?? ''}: ${formatCurrency(Number(ctx.parsed.y ?? 0))}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: p.text, font: { size: 11, weight: 'bold' } },
          grid: { display: false },
        },
        y: {
          ticks: {
            color: p.text,
            font: { size: 10 },
            callback: (v) => formatCompactCurrency(Number(v)),
          },
          grid: { color: p.grid },
        },
      },
    },
  });
}

export function renderClientEvolutionChart(
  canvasId: string,
  points: Array<{ label: string; value: number }>,
  mode: 'daily' | 'monthly',
  theme: ThemeMode,
): void {
  const p = palette(theme);
  mountChart(canvasId, {
    type: mode === 'monthly' ? 'bar' : 'line',
    data: {
      labels: points.map((pt) => pt.label),
      datasets: [
        {
          label: 'Compras',
          data: points.map((pt) => pt.value),
          borderColor: p.orange,
          backgroundColor:
            mode === 'monthly' ? p.orange : 'rgba(249, 115, 22, 0.16)',
          borderWidth: 2,
          fill: mode === 'daily',
          tension: 0.3,
          pointRadius: mode === 'daily' ? 2.5 : 0,
          borderRadius: mode === 'monthly' ? 5 : 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: p.tooltipBg,
          titleColor: p.tooltipText,
          bodyColor: p.tooltipText,
          callbacks: {
            label: (ctx) => `Compras: ${formatCurrency(Number(ctx.parsed.y ?? 0))}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: p.text, autoSkipPadding: 10, maxRotation: 0, font: { size: 10 } },
          grid: { display: false },
        },
        y: {
          ticks: {
            color: p.text,
            font: { size: 10 },
            callback: (v) => formatCompactCurrency(Number(v)),
          },
          grid: { color: p.grid },
        },
      },
    },
  });
}
