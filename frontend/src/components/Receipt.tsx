import type { Me, PublicReceipt, Sale } from "../api/types";
import { dateTime, money, phone } from "../utils/format";
import { Logo } from "./Logo";
import { Qr } from "./Qr";

/** Chekda ko'rinadigan ma'lumot: kassadagi savdo ham, QR orqali ochilgan chek ham shu ko'rinishga keltiriladi. */
export type ReceiptView = Omit<PublicReceipt, "lines"> & {
  lines: PublicReceipt["lines"];
  customer?: string;
  public_token?: string;
};

export function saleReceipt(sale: Sale, me: Me | null): ReceiptView {
  const branch = me?.branches.find((b) => b.id === sale.branch);
  return {
    ...sale,
    business_name: me?.business.name ?? "",
    business_phone: me?.business.phone ?? "",
    branch_address: branch?.address ?? "",
    customer: sale.customer_info ? (sale.customer_info.full_name || sale.customer_info.phone) : undefined,
  };
}

export function receiptUrl(token: string) {
  return `${window.location.origin}/chek/${token}`;
}

const sum = (v: string) => money(v).replace(" so'm", "");

/** Savdo cheki: 80 mm kassa printeriga mos, QR-kod bilan (xaridor chekni telefonida ochadi). */
export function Receipt({ data }: { data: ReceiptView }) {
  const contacts = [data.branch_address, data.business_phone && phone(data.business_phone)].filter(Boolean).join(" · ");
  return (
    <div className="receipt">
      <div className="receipt-head">
        <div className="receipt-brand"><Logo size={22} /> {data.business_name}</div>
        <div className="muted">{data.branch_name}</div>
        {contacts && <div className="muted">{contacts}</div>}
      </div>

      <div className="receipt-meta">
        <div className="spread"><b>Chek № {data.id}</b><span className="num">{dateTime(data.created_at)}</span></div>
        {data.cashier_name && <div className="spread"><span className="muted">Sotuvchi</span><span>{data.cashier_name}</span></div>}
        {data.customer && <div className="spread"><span className="muted">Mijoz</span><span>{data.customer}</span></div>}
      </div>

      <div className="receipt-lines">
        {data.lines.map((l) => (
          <div key={l.id} className="receipt-line">
            <div className="receipt-line-name">{l.variant_name}</div>
            <div className="spread num">
              <span className="muted">{l.quantity} × {sum(l.unit_price)}</span>
              <span>{sum(String(Number(l.unit_price) * l.quantity))}</span>
            </div>
            {Number(l.auto_discount) > 0 && (
              <div className="spread num receipt-discount"><span>{l.discount_label}</span><span>−{sum(l.auto_discount)}</span></div>
            )}
            {Number(l.discount_amount) > 0 && (
              <div className="spread num receipt-discount"><span>Chegirma</span><span>−{sum(l.discount_amount)}</span></div>
            )}
          </div>
        ))}
      </div>

      <div className="receipt-totals">
        <div className="spread num"><span>Summa</span><span>{money(data.subtotal)}</span></div>
        {Number(data.discount_total) > 0 && (
          <div className="spread num receipt-discount"><span>Chegirma</span><span>−{money(data.discount_total)}</span></div>
        )}
        {Number(data.bonus_spent) > 0 && (
          <div className="spread num"><span>Bonus bilan to'landi</span><span>−{money(data.bonus_spent)}</span></div>
        )}
        <div className="spread num receipt-total"><span>JAMI</span><span>{money(data.total)}</span></div>
        <div className="spread"><span className="muted">To'lov turi</span><span>{data.payment_type_display}</span></div>
        {Number(data.bonus_earned) > 0 && (
          <div className="spread num"><span className="muted">Yig'ilgan bonus (24 soatdan keyin)</span><span>+{sum(data.bonus_earned)}</span></div>
        )}
      </div>

      {data.public_token && (
        <div className="receipt-qr">
          <Qr value={receiptUrl(data.public_token)} size={96} label="Chek havolasi QR-kodi" />
          <span>Chekni telefoningizda ochish uchun QR-kodni skaner qiling</span>
        </div>
      )}
      <div className="receipt-foot">
        <b>Xaridingiz uchun rahmat!</b>
        <span className="muted">Modiq orqali chiqarildi</span>
      </div>
    </div>
  );
}
