const MEGA_BYTES_PER_SEC = 1024 ** 2;

/** 网速文案：≥1M/s 记 M，≥1K/s 记 K，其余记 B */
export function formatRate(bytesPerSec: number): string {
  if (bytesPerSec >= MEGA_BYTES_PER_SEC) {
    return `${(bytesPerSec / MEGA_BYTES_PER_SEC).toFixed(1)}M`;
  }
  if (bytesPerSec >= 1024) {
    return `${(bytesPerSec / 1024).toFixed(0)}K`;
  }
  return `${bytesPerSec.toFixed(0)}B`;
}

/** 是否高吞吐（≥1M/s；上下行同一规则） */
export function isMegaRate(bytesPerSec: number): boolean {
  return bytesPerSec >= MEGA_BYTES_PER_SEC;
}
