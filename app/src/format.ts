const pad = (n: number) => String(n).padStart(2, '0');

export const formatTime = (t: number, withSeconds = false) => {
  const d = new Date(t);
  const base = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return withSeconds ? `${base}:${pad(d.getSeconds())}` : base;
};

export const formatHour = (h: number) => `${pad(h)}:00`;

export const formatDuration = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`;
};

export const dayLabel = (t: number, now: number) => {
  const day = new Date(t).toDateString();
  if (day === new Date(now).toDateString()) return 'TODAY';
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (day === yesterday.toDateString()) return 'YESTERDAY';
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }).toUpperCase();
};

export const blindLabel = (percent: number) =>
  percent <= 0 ? 'Up' : percent >= 100 ? 'Down' : `${Math.round(percent)}%`;
