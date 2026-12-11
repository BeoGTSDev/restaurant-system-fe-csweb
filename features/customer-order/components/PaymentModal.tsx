"use client";
import { tr } from "../i18n";
import type { Language } from "../i18n";
import { formatMoney } from "../orderRules";
import { copy } from "../copy";
import type { SePayPayment } from "../types";
import Icon from "./Icon";

const money = formatMoney;

export default function PaymentModal({ payment, language, onClose }: { payment: SePayPayment; language: Language; onClose: () => void }) {
  const paid = payment.status === "Paid";
  const terminal = payment.status === "Failed" || payment.status === "Expired";
  return <div className="overlay paymentOverlay"><section className="paymentCard">
    <button className="closeButton" onClick={onClose}><Icon name="close" /></button>
    <p className="eyebrow">{paid ? tr(language, "paymentConfirmed") : terminal ? tr(language, "paymentIncomplete") : tr(language, "secureTransfer")}</p>
    <h2>{paid ? tr(language, "thankYou") : terminal ? tr(language, "tryAgain") : tr(language, "scanToPay")}</h2>
    {paid ? <div className="paymentSuccess"><Icon name="check" size={38} /><b>{money(payment.amount, language)}</b><span>{tr(language, "receipt")} #{payment.receiptId}</span></div> :
      terminal ? <div className="paymentFailure"><Icon name="close" size={32} /><p>{payment.failureReason || tr(language, "paymentInactive")}</p></div> :
        <>
          {/* The provider generates this QR dynamically; Next image optimization would cache payment-specific URLs. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="paymentQr" src={payment.qrUrl} alt={`Payment QR for ${payment.reference}`} />
          <div className="paymentAmount"><span>{copy[language].amountDue}</span><b>{money(payment.amount, language)}</b></div>
          <dl className="paymentDetails"><div><dt>{tr(language, "account")}</dt><dd>{payment.accountNumber}</dd></div><div><dt>{tr(language, "accountName")}</dt><dd>{payment.accountName}</dd></div><div><dt>{tr(language, "transferContent")}</dt><dd>{payment.reference}</dd></div></dl>
          <p className="paymentHint">{tr(language, "transferHint")}</p>
          <div className="paymentWaiting"><i /> {tr(language, "waitingPayment")}</div>
        </>}
  </section></div>;
}
