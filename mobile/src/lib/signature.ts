// Conversion des tracés de signature en image SVG (data URL) transmise au back-office
export type Point = [number, number];

export function strokesToPath(strokes: Point[][]): string {
  return strokes
    .filter((s) => s.length > 0)
    .map((s) => s.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + (s.length === 1 ? ' l0.1 0' : ''))
    .join(' ');
}

export function signatureDataUrl(strokes: Point[][], width: number, height: number): string {
  const d = strokesToPath(strokes);
  if (!d) return '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="${Math.round(height)}" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}"><path d="${d}" fill="none" stroke="#0a2342" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}
