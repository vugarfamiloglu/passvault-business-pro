'use client';

import { useEffect, useRef } from 'react';

/** Wraps a `table.rt`, adding drag handles to every column header but the last. */
export function Resizable({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const table = ref.current?.querySelector('table.rt');
    if (!table) return;
    const ths = Array.from(table.querySelectorAll('thead th')) as HTMLElement[];
    ths.forEach((th, i) => {
      if (i === ths.length - 1 || th.querySelector('.col-resizer')) return;
      th.style.position = 'relative';
      const handle = document.createElement('span');
      handle.className = 'col-resizer';
      let sx = 0;
      let sw = 0;
      const move = (e: MouseEvent) => {
        th.style.width = `${Math.max(60, sw + (e.pageX - sx))}px`;
      };
      const up = () => {
        handle.classList.remove('drag');
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', up);
        document.body.style.userSelect = '';
      };
      handle.addEventListener('mousedown', (e) => {
        sx = e.pageX;
        sw = th.offsetWidth;
        handle.classList.add('drag');
        document.body.style.userSelect = 'none';
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
        e.preventDefault();
      });
      th.appendChild(handle);
    });
  });

  return <div ref={ref} className="tablewrap">{children}</div>;
}
