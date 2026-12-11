"use client";
import { useState } from "react";
import { tr } from "../i18n";
import type { Language } from "../i18n";
import { copy } from "../copy";
import type { BillSnapshot } from "../types";
import Icon from "./Icon";
import BillBreakdown from "./BillBreakdown";


export default function CheckoutModal({
  bill,
  language,
  loading,
  onApplyVoucher,
  onPay,
  onClose,
}: {
  bill: BillSnapshot;
  language: Language;
  loading: boolean;
  onApplyVoucher: (code: string) => Promise<void>;
  onPay: () => Promise<void>;
  onClose: () => void;
}) {
  const [voucherCode, setVoucherCode] = useState(bill.voucherCode || "");
  const [showVoucher, setShowVoucher] = useState(Boolean(bill.voucherCode));
  const [voucherDecided, setVoucherDecided] = useState(Boolean(bill.voucherCode));
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const text = copy[language];
  // Screen action: changes and saves apply. It reads page state, may call the backend, and updates the UI state.
  const apply = async () => {
    if (!voucherCode.trim()) return;
    setApplying(true);
    setError("");
    try {
      await onApplyVoucher(voucherCode.trim().toUpperCase());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : tr(language, "voucherError"));
    } finally {
      setApplying(false);
    }
  };
  return <div className="overlay checkoutOverlay" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="checkoutCard">
      <button className="closeButton" onClick={onClose}><Icon name="close" /></button>
      <p className="eyebrow">{tr(language, "secureCheckout")}</p>
      <h2>{text.voucherQuestion}</h2>
      {!voucherDecided ? <div className="voucherChoice">
        <button onClick={() => { setShowVoucher(true); setVoucherDecided(true); }}>{tr(language, "haveVoucher")}</button>
        <button onClick={() => { setShowVoucher(false); setVoucherDecided(true); }}>{text.noVoucher}</button>
      </div> : showVoucher ? <div className="voucherEntry">
        <input value={voucherCode} onChange={event => setVoucherCode(event.target.value.toUpperCase())} placeholder="DR10001 / FD50002" />
        <button disabled={applying} onClick={apply}>{applying ? "..." : text.apply}</button>
      </div> : <button className="addVoucherLink" onClick={() => setShowVoucher(true)}>+ {tr(language, "addVoucher")}</button>}
      {error && <p className="checkoutError">{error}</p>}
      <BillBreakdown bill={bill} language={language} amountLabel={text.amountDue} />
      <button className="primaryButton full" disabled={loading} onClick={onPay}>
        {loading ? tr(language, "preparingSecurePayment") : text.pay}<Icon name="chevron" />
      </button>
    </section>
  </div>;
}
