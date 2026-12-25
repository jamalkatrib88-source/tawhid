export function dimsForRatio(r: string): { W: number; H: number } {
  if (r === '4:5') return { W: 1080, H: 1350 };
  if (r === '2:3') return { W: 1080, H: 1620 };
  if (r === '9:16') return { W: 1080, H: 1920 };
  if (r === '16:9') return { W: 1600, H: 900 };
  if (r === 'a4_land') return { W: 1520, H: 1080 };
  return { W: 1080, H: 1080 };
}
