import { code128 } from "../utils/code128";

/** Shtrix-kod (Code 128) SVG ko'rinishida: printerda aniq chiqadi, skaner o'qiydi. */
export function Barcode({ value, height = 48, className }: { value: string; height?: number; className?: string }) {
  const widths = code128(value);
  const quiet = 10; // skaner chetni ajratishi uchun ikki tomonda oq joy
  const total = widths.reduce((a, b) => a + b, 0) + quiet * 2;
  let x = quiet;
  const bars: string[] = [];
  widths.forEach((w, i) => {
    if (i % 2 === 0) bars.push(`M${x} 0h${w}v${height}h-${w}z`);
    x += w;
  });
  return (
    <svg className={className} viewBox={`0 0 ${total} ${height}`} preserveAspectRatio="none"
         role="img" aria-label={`Shtrix-kod ${value}`}>
      <rect width={total} height={height} fill="#fff" />
      <path d={bars.join("")} fill="#000" shapeRendering="crispEdges" />
    </svg>
  );
}
