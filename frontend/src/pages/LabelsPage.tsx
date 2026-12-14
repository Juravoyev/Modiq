import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { api, qs } from "../api/client";
import type { Page, Variant } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { Barcode } from "../components/Barcode";
import { Icon } from "../components/Icon";
import { Empty, ErrorBox, PageHeader, ProductThumb } from "../components/ui";
import { money } from "../utils/format";
import { useAsync, useDebounced } from "../utils/useAsync";

interface Row { variant: Variant; copies: number }
type Format = "printer" | "a4";

const FORMATS: { value: Format; label: string; hint: string; page: string }[] = [
  { value: "printer", label: "Yorliq printeri", hint: "58 × 40 mm, har bir yorliq alohida", page: "58mm 40mm" },
  { value: "a4", label: "A4 qog'oz", hint: "Bir varaqda 3 × 8 = 24 ta yorliq", page: "A4" },
];

/** Shtrix-kod kiritilmagan variant uchun SKU ishlatiladi: kassa uni ham topadi. */
export const labelCode = (v: Variant) => v.barcode || v.sku;

/** Narx yorliqlari: tovar nomi, rangi va o'lchami, narxi va shtrix-kod. Kassa skaneri shu kodni o'qiydi. */
export function LabelsPage() {
  const { branch, me } = useAuth();
  const [params] = useSearchParams();
  const [rows, setRows] = useState<Row[]>([]);
  const [format, setFormat] = useState<Format>("printer");
  const [query, setQuery] = useState("");
  const search = useDebounced(query.trim(), 250);

  // Tovar sahifasidan kelinganda (?product=ID) uning hamma variantlari qoldiq soni bilan qo'shiladi.
  const productId = params.get("product");
  useEffect(() => {
    if (!productId || !branch) return;
    api<Page<Variant>>(`/catalog/variants/${qs({ product: productId, branch: branch.id, is_active: true, page_size: 100 })}`)
      .then((p) => setRows(p.results.map((v) => ({ variant: v, copies: Math.max(v.stock ?? 0, 1) }))))
      .catch(() => {});
  }, [productId, branch]);

  const found = useAsync(
    () => search
      ? api<Page<Variant>>(`/catalog/variants/${qs({ search, branch: branch?.id, is_active: true, page_size: 8 })}`)
      : Promise.resolve(null),
    [search, branch?.id],
  );

  function addVariant(v: Variant) {
    setRows((rs) => rs.some((r) => r.variant.id === v.id) ? rs : [...rs, { variant: v, copies: Math.max(v.stock ?? 0, 1) }]);
  }
  const setCopies = (id: number, copies: number) =>
    setRows((rs) => rs.map((r) => (r.variant.id === id ? { ...r, copies: Math.max(0, Math.min(copies, 500)) } : r)));

  const labels = rows.flatMap((r) => Array.from({ length: r.copies }, () => r.variant));
  const fmt = FORMATS.find((f) => f.value === format)!;

  return (
    <div className="stack">
      {/* Chop etishda qog'oz o'lchami tanlangan formatga moslanadi. */}
      <style>{`@media print { @page { size: ${fmt.page}; margin: ${format === "a4" ? "8mm" : "0"}; } }`}</style>

      <div className="stack no-print">
        <PageHeader title="Narx yorliqlari" subtitle="Shtrix-kodli yorliqlarni chop etib, tovarga yopishtiring">
          <button className="btn btn-primary" disabled={!labels.length} onClick={() => window.print()}>
            <Icon name="printer" size={17} /> Chop etish ({labels.length})
          </button>
        </PageHeader>

        <div className="grid-2">
          <div className="card stack">
            <h2>1. Tovarlarni tanlang</h2>
            <div className="search-box">
              <Icon name="search" size={20} />
              <input className="input" type="search" placeholder="Tovar nomi, SKU yoki shtrix-kod" value={query}
                     onChange={(e) => setQuery(e.target.value)} aria-label="Tovar qidirish" />
            </div>
            {!search && <span className="muted">Topilgan tovarni bosing: u pastdagi ro'yxatga qo'shiladi.</span>}
            {found.error && <ErrorBox message={found.error} />}
            {found.data && (found.data.results.length === 0 ? <span className="muted">Hech narsa topilmadi.</span> : (
              <div className="pick-list">
                {found.data.results.map((v) => (
                  <button key={v.id} className="pick-item" onClick={() => addVariant(v)}>
                    <ProductThumb src={v.product_image} size={36} />
                    <span className="grow">
                      <b>{v.product_name}</b>
                      <span className="muted"> · {v.color_name} · {v.size_name}</span>
                    </span>
                    <Icon name="plus" size={18} />
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="card stack">
            <h2>2. Formatni tanlang</h2>
            <div className="stack gap-2" role="radiogroup" aria-label="Yorliq formati">
              {FORMATS.map((f) => (
                <button key={f.value} role="radio" aria-checked={format === f.value}
                        className={`option-card ${format === f.value ? "on" : ""}`} onClick={() => setFormat(f.value)}>
                  <b>{f.label}</b><span className="muted">{f.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="card"><Empty title="Hali tovar tanlanmagan" hint="Yuqorida qidirib toping yoki tovar sahifasidagi “Yorliq” tugmasini bosing." /></div>
        ) : (
          <div className="card stack">
            <h2>3. Nechta chiqarish</h2>
            <table className="table">
              <thead><tr><th>Tovar</th><th>Kod</th><th className="right">Qoldiq</th><th className="right">Yorliq soni</th><th /></tr></thead>
              <tbody>
                {rows.map(({ variant: v, copies }) => (
                  <tr key={v.id}>
                    <td><b>{v.product_name}</b> <span className="muted">{v.color_name} · {v.size_name}</span></td>
                    <td className="num">{labelCode(v)}</td>
                    <td className="right num">{v.stock ?? 0}</td>
                    <td className="right">
                      <input className="input input-sm num right" type="number" min={0} max={500} value={copies}
                             onChange={(e) => setCopies(v.id, Number(e.target.value))} aria-label="Yorliq soni" />
                    </td>
                    <td className="right">
                      <button className="icon-btn" aria-label="Olib tashlash" onClick={() => setRows(rows.filter((r) => r.variant.id !== v.id))}>
                        <Icon name="x" size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {labels.length > 0 && <h2 className="section-title">Ko'rinishi</h2>}
      </div>

      <div className={`label-sheet label-${format}`}>
        {labels.map((v, i) => (
          <div key={i} className="price-label">
            <div className="price-label-shop">{me?.business.name}</div>
            <div className="price-label-name">{v.product_name}</div>
            <div className="price-label-meta">{v.color_name} · {v.size_name}</div>
            <div className="price-label-price num">{money(v.effective_sale_price)}</div>
            <Barcode value={labelCode(v)} className="price-label-barcode" height={40} />
            <div className="price-label-code num">{labelCode(v)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
