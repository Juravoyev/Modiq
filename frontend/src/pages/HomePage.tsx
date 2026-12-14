import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { api, qs } from "../api/client";
import type { Activity, Page, Sale } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { Icon, type IconName } from "../components/Icon";
import { ErrorBox } from "../components/ui";
import { dateTime, money } from "../utils/format";
import { useAsync } from "../utils/useAsync";
import { ActivityList } from "./ActivityPage";
import type { Dashboard } from "./DashboardPage";

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const WEEKDAYS = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];

function tashkentNow() {
  // Brauzer qaysi mintaqada bo'lmasin, salomlashish va sana Toshkent vaqti bo'yicha.
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Tashkent" }));
}

function greeting(hour: number) {
  if (hour < 5) return "Xayrli tun";
  if (hour < 11) return "Xayrli tong";
  if (hour < 18) return "Xayrli kun";
  return "Xayrli kech";
}

interface Action { to: string; label: string; hint: string; icon: IconName; managerOnly?: boolean }
const ACTIONS: Action[] = [
  { to: "/pos", label: "Kassa", hint: "Yangi savdo", icon: "cart" },
  { to: "/receipts", label: "Kirim", hint: "Tovar qabul qilish", icon: "inbox", managerOnly: true },
  { to: "/products/new", label: "Yangi tovar", hint: "Katalogga qo'shish", icon: "shirt", managerOnly: true },
  { to: "/labels", label: "Yorliqlar", hint: "Shtrix-kod chop etish", icon: "barcode" },
  { to: "/returns", label: "Qaytarish", hint: "Yaroqsiz tovar", icon: "undo" },
  { to: "/stock", label: "Qoldiq", hint: "Ombordagi tovar", icon: "box" },
  { to: "/customers", label: "Mijozlar", hint: "Bonus va imtiyoz", icon: "user" },
  { to: "/dashboard", label: "Hisobot", hint: "Tushum va foyda", icon: "chart", managerOnly: true },
];

/** Tizimga kirgandan keyin ochiladigan sahifa: bugungi holat, tezkor amallar va so'nggi voqealar. */
export function HomePage() {
  const { me, branch, isManager } = useAuth();
  const now = tashkentNow();
  const firstName = (me?.full_name || "").split(" ")[0];
  const actions = ACTIONS.filter((a) => isManager || !a.managerOnly);

  return (
    <div className="stack home">
      <section className="hero">
        <div className="hero-text">
          <span className="hero-date">{now.getDate()}-{MONTHS[now.getMonth()]}, {WEEKDAYS[now.getDay()]}</span>
          <h1>{greeting(now.getHours())}{firstName ? `, ${firstName}` : ""}!</h1>
          <p>{me?.business.name} · {branch?.name}</p>
        </div>
        <Link to="/pos" className="btn btn-lg hero-cta"><Icon name="cart" size={20} /> Kassani ochish</Link>
      </section>

      {isManager ? <ManagerToday /> : <CashierToday userId={me?.id} />}

      <section className="stack gap-2">
        <h2 className="section-title">Tezkor amallar</h2>
        <div className="quick-grid">
          {actions.map((a) => (
            <Link key={a.to} to={a.to} className="quick-card">
              <span className="quick-icon"><Icon name={a.icon} size={22} /></span>
              <span className="quick-text"><b>{a.label}</b><span className="muted">{a.hint}</span></span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid-2">
        <RecentSales />
        {isManager && <RecentActivity />}
      </div>
    </div>
  );
}

function Kpi({ label, value, hint, icon, to, tone }: {
  label: string; value: string; hint?: ReactNode; icon: IconName; to?: string; tone?: "warn";
}) {
  const body = (
    <>
      <div className="tile-head">
        <span className="muted">{label}</span>
        <span className={`tile-icon ${tone === "warn" ? "tile-icon-warn" : ""}`}><Icon name={icon} size={18} /></span>
      </div>
      <div className={`tile-value num ${tone === "warn" ? "tile-warn" : ""}`}>{value}</div>
      {hint && <div className="muted">{hint}</div>}
    </>
  );
  return to ? <Link to={to} className="card tile tile-link">{body}</Link> : <div className="card tile">{body}</div>;
}

function Trend({ today, yesterday }: { today: number; yesterday: number }) {
  if (!yesterday) return <>Kecha savdo bo'lmagan</>;
  const pct = Math.round(((today - yesterday) / yesterday) * 100);
  return (
    <span className={pct >= 0 ? "trend-up" : "trend-down"}>
      {pct >= 0 ? "▲" : "▼"} {Math.abs(pct)}% <span className="muted">kechagiga nisbatan</span>
    </span>
  );
}

function ManagerToday() {
  const { branch } = useAuth();
  const { data, error, reload } = useAsync(
    () => api<Dashboard>(`/sales/dashboard/${qs({ days: 7, branch: branch?.id })}`),
    [branch?.id],
  );
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <div className="tiles">{[0, 1, 2, 3].map((i) => <div key={i} className="card tile skeleton tile-skeleton" />)}</div>;

  const yesterday = data.daily.length > 1 ? Number(data.daily[data.daily.length - 2].revenue) : 0;
  const max = Math.max(...data.daily.map((d) => Number(d.revenue)), 1);
  return (
    <>
      {data.pending_returns > 0 && (
        <Link to="/returns" className="alert alert-warn plain-link">
          <Icon name="clock" className="alert-icon" /> {data.pending_returns} ta qaytarish so'rovi tasdiqni kutmoqda <Icon name="chevron-right" size={16} />
        </Link>
      )}
      <div className="tiles">
        <Kpi icon="wallet" label="Bugungi tushum" value={money(data.today.revenue)}
             hint={<Trend today={Number(data.today.revenue)} yesterday={yesterday} />} />
        <Kpi icon="receipt" label="Savdolar" value={String(data.today.sales_count)} hint={`O'rtacha chek: ${money(data.today.avg_check)}`} to="/sales" />
        <Kpi icon="alert" label="Kam qolgan tovarlar" value={`${data.stock.low_count} ta`} hint="Kirim qilish vaqti" to="/stock"
             tone={data.stock.low_count > 0 ? "warn" : undefined} />
        <div className="card tile">
          <div className="tile-head"><span className="muted">Oxirgi 7 kun</span><span className="tile-icon"><Icon name="trending" size={18} /></span></div>
          <div className="tile-value num">{money(data.period.revenue)}</div>
          <div className="spark" role="img" aria-label="Oxirgi 7 kunlik tushum">
            {data.daily.map((d) => (
              <span key={d.date} title={`${d.date}: ${money(d.revenue)}`} style={{ height: `${Math.max((Number(d.revenue) / max) * 100, 4)}%` }} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function CashierToday({ userId }: { userId?: number }) {
  const { branch } = useAuth();
  const { data } = useAsync(
    () => api<Page<Sale>>(`/sales/${qs({ branch: branch?.id, cashier: userId, page_size: 50 })}`),
    [branch?.id, userId],
  );
  const today = tashkentNow().toDateString();
  const mine = (data?.results ?? []).filter((s) => new Date(new Date(s.created_at).toLocaleString("en-US", { timeZone: "Asia/Tashkent" })).toDateString() === today);
  const total = mine.reduce((sum, s) => sum + Number(s.total), 0);
  return (
    <div className="tiles">
      <Kpi icon="wallet" label="Bugun men sotdim" value={money(total)} />
      <Kpi icon="receipt" label="Cheklar soni" value={String(mine.length)} to="/sales" />
    </div>
  );
}

function RecentSales() {
  const { branch } = useAuth();
  const { data, error } = useAsync(() => api<Page<Sale>>(`/sales/${qs({ branch: branch?.id, page_size: 6 })}`), [branch?.id]);
  return (
    <div className="card stack">
      <div className="spread"><h2>So'nggi savdolar</h2><Link to="/sales" className="link-more">Hammasi <Icon name="chevron-right" size={14} /></Link></div>
      {error ? <ErrorBox message={error} /> : !data ? <div className="skeleton list-skeleton" /> : !data.results.length ? (
        <span className="muted">Hali savdo yo'q. Birinchi savdoni kassada qiling.</span>
      ) : (
        <ul className="mini-list">
          {data.results.map((s) => (
            <li key={s.id}>
              <span className="mini-icon"><Icon name="receipt" size={16} /></span>
              <span className="grow">
                <b>Chek № {s.id}</b>
                <span className="muted"> · {s.lines.reduce((n, l) => n + l.quantity, 0)} dona · {s.payment_type_display}</span>
                <span className="muted mini-sub">{dateTime(s.created_at)}{s.cashier_name ? ` · ${s.cashier_name}` : ""}</span>
              </span>
              <b className="num">{money(s.total)}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RecentActivity() {
  const { data, error } = useAsync(() => api<Page<Activity>>(`/audit/${qs({ exclude_kind: "login", page_size: 6 })}`), []);
  return (
    <div className="card stack">
      <div className="spread"><h2>So'nggi harakatlar</h2><Link to="/activity" className="link-more">Jurnal <Icon name="chevron-right" size={14} /></Link></div>
      {error ? <ErrorBox message={error} /> : !data ? <div className="skeleton list-skeleton" /> : !data.results.length ? (
        <span className="muted">Hali yozuv yo'q.</span>
      ) : <ActivityList items={data.results} compact />}
    </div>
  );
}
