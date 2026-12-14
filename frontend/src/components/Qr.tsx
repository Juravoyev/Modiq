import qrcode from "qrcode-generator";

/** QR-kod SVG ko'rinishida (havola yoki matn uchun). */
export function Qr({ value, size = 120, label }: { value: string; size?: number; label?: string }) {
  const qr = qrcode(0, "M");
  qr.addData(value);
  qr.make();
  const n = qr.getModuleCount();
  const quiet = 2;
  let d = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
  }
  const full = n + quiet * 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${full} ${full}`} role="img" aria-label={label ?? "QR-kod"}>
      <rect width={full} height={full} fill="#fff" />
      <path d={d} fill="#000" shapeRendering="crispEdges" />
    </svg>
  );
}
