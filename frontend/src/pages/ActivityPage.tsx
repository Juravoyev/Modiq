import { useState } from "react";

import { api, qs } from "../api/client";
import type { Activity, ActivityKind, Page } from "../api/types";
import { Icon, type IconName } from "../components/Icon";
import { Empty, ErrorBox, Loading, PageHeader, Pagination } from "../components/ui";
import { useAsync, useDebounced } from "../utils/useAsync";

export const KIND_ICON: Record<ActivityKind, IconName> = {
  login: "log-in", sale: "receipt", return: "undo", stock: "box", product: "shirt", price: "tag",
  promotion: "gift", customer: "user", staff: "users", settings: "sliders",
};

const KINDS: { value: ActivityKind | ""; label: string }[] = [
  { value: "", label: "Hammasi" },
  { value: "sale", label: "Savdo" },
  { value: "price", label: "Narx" },
  { value: "return", label: "Qaytarish" },
  { value: "stock", label: "Ombor" },
  { value: "product", label: "Tovar" },
  { value: "promotion", label: "Aksiya" },
  { value: "staff", label: "Xodim" },
  { value: "customer", label: "Mijoz" },
  { value: "login", label: "Kirish" },
  { value: "settings", label: "Sozlama" },
];

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("ru-RU", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit" });
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("ru-RU", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", year: "numeric" });

/** Jurnal yozuvlari: kun bo'yicha guruhlangan, har birida vaqt, xodim va amal. */
export function ActivityList({ items, compact = false }: { items: Activity[]; compact?: boolean }) {
  let lastDay = "";
  return (
    <ul className="activity-list">
      {items.map((a) => {
        const d = day(a.created_at);
        const header = !compact && d !== lastDay;
        lastDay = d;
        return (
          <li key={a.id}>
            {header && <div className="activity-day">{d}</div>}
            <div className="activity-item">
              <span className={`activity-icon kind-${a.kind}`}><Icon name={KIND_ICON[a.kind]} size={16} /></span>
              <div className="grow">
                <div className="activity-text">{a.text}</div>
                <div className="muted">
                  {a.user_name || "Tizim"}{a.branch_name ? ` · ${a.branch_name}` : ""} · {compact ? `${d} ` : ""}{time(a.created_at)}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ActivityPage() {
  const [kind, setKind] = useState<ActivityKind | "">("");
  const [query, setQuery] = useState("");
  const search = useDebounced(query.trim(), 300);
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAsync(
    () => api<Page<Activity>>(`/audit/${qs({ kind: kind || undefined, search: search || undefined, page })}`),
    [kind, search, page],
  );

  return (
    <div className="stack">
      <PageHeader title="Faoliyat jurnali" subtitle="Kim, qachon va nima qildi. Yozuvlarni o'zgartirib yoki o'chirib bo'lmaydi." />
      <div className="row gap-2" role="radiogroup" aria-label="Amal turi">
        {KINDS.map((k) => (
          <button key={k.value} role="radio" aria-checked={kind === k.value} className={`chip ${kind === k.value ? "on" : ""}`}
                  onClick={() => { setKind(k.value); setPage(1); }}>
            {k.label}
          </button>
        ))}
      </div>
      <div className="search-box">
        <Icon name="search" size={20} />
        <input className="input" type="search" placeholder="Xodim ismi yoki matn bo'yicha qidirish" value={query}
               onChange={(e) => { setQuery(e.target.value); setPage(1); }} aria-label="Jurnaldan qidirish" />
      </div>
      <div className="card">
        {loading && !data ? <Loading /> : error || !data ? <ErrorBox message={error ?? "Xatolik"} onRetry={reload} /> :
          !data.results.length ? <Empty title="Yozuv yo'q" hint="Tanlangan filtr bo'yicha hech narsa topilmadi." /> : (
            <>
              <ActivityList items={data.results} />
              <Pagination page={page} count={data.count} onChange={setPage} />
            </>
          )}
      </div>
    </div>
  );
}
