const MINUTE = 60;
const HOUR = 3600;
const DAY = 86400;

export function formatGoalElapsed(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(seconds / DAY);
  const hours = Math.floor((seconds % DAY) / HOUR);
  const minutes = Math.floor((seconds % HOUR) / MINUTE);
  const secs = seconds % MINUTE;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}

export function nextTickDelay(elapsedSeconds: number): number {
  const elapsedMs = Math.max(0, elapsedSeconds * 1000);
  const unitMs = elapsedSeconds >= DAY ? MINUTE * 1000 : 1000;
  const remainder = elapsedMs % unitMs;
  return Math.max(50, Math.ceil(unitMs - remainder));
}
