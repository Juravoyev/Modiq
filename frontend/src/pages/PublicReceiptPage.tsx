import { Link, useParams } from "react-router-dom";

import { api } from "../api/client";
import type { PublicReceipt } from "../api/types";
import { Icon } from "../components/Icon";
import { Logo } from "../components/Logo";
import { Receipt } from "../components/Receipt";
import { ErrorBox, Loading } from "../components/ui";
import { useAsync } from "../utils/useAsync";

/** Xaridor chekdagi QR-kodni skaner qilganda ochiladigan sahifa. Kirish talab qilinmaydi. */
export function PublicReceiptPage() {
  const { token = "" } = useParams();
  const { data, error, reload } = useAsync(
    () => api<PublicReceipt>(`/sales/public/${encodeURIComponent(token)}/`, { auth: false }),
    [token],
  );

  return (
    <div className="public-receipt">
      <header className="public-receipt-bar no-print">
        <Link to="/" className="row gap-2 legal-logo"><Logo size={26} /> Modiq</Link>
        <span className="muted">Elektron chek</span>
      </header>
      {error ? <ErrorBox message={error} onRetry={reload} /> : !data ? <Loading /> : (
        <>
          <div className="card receipt-card"><Receipt data={data} /></div>
          <button className="btn btn-secondary no-print" onClick={() => window.print()}>
            <Icon name="printer" size={17} /> Chop etish yoki PDF saqlash
          </button>
        </>
      )}
    </div>
  );
}
