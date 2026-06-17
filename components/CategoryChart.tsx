'use client';

import { useEffect, useRef } from 'react';
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip } from 'chart.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const v = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function CategoryChart({ labels, values }: { labels: string[]; values: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const chart = new Chart(ref.current, {
      type: 'bar',
      data: { labels, datasets: [{ data: values, backgroundColor: v('--key'), borderRadius: 6, maxBarThickness: 36 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { backgroundColor: v('--ink'), titleColor: v('--bg'), bodyColor: v('--bg'), padding: 10, cornerRadius: 8 },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: v('--ink-2'), font: { size: 11 } } },
          y: { grid: { color: v('--line') }, ticks: { color: v('--ink-2'), precision: 0 }, beginAtZero: true },
        },
      },
    });

    const obs = new MutationObserver(() => {
      chart.data.datasets[0].backgroundColor = v('--key');
      const sc = chart.options.scales as Record<string, { ticks?: { color?: string }; grid?: { color?: string } }>;
      if (sc.x?.ticks) sc.x.ticks.color = v('--ink-2');
      if (sc.y?.ticks) sc.y.ticks.color = v('--ink-2');
      if (sc.y?.grid) sc.y.grid.color = v('--line');
      chart.update();
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      obs.disconnect();
      chart.destroy();
    };
  }, [labels, values]);

  return <div className="chart"><canvas ref={ref} /></div>;
}
