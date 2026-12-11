"use client";
import { tr } from "../i18n";
import type { Language } from "../i18n";
import { formatMoney } from "../orderRules";
import type { BillSnapshot } from "../types";

const money = formatMoney;

export default function BillBreakdown({ bill, language, amountLabel }: { bill: BillSnapshot; language: Language; amountLabel: string }) {
  return <div className="billBreakdown">
    <div><span>{tr(language, "subtotal")}</span><b>{money(bill.subtotal, language)}</b></div>
    {bill.voucherDiscountAmount > 0 && <div className="discountLine"><span>{tr(language, "voucher")} {bill.voucherCode}</span><b>− {money(bill.voucherDiscountAmount, language)}</b></div>}
    {bill.billDiscountAmount > 0 && <div className="discountLine"><span>{tr(language, "serviceRecovery")} ({bill.billDiscountPercent}%)<small>{bill.billDiscountReason}</small></span><b>− {money(bill.billDiscountAmount, language)}</b></div>}
    {bill.foodVatAmount > 0 && <div><span>{tr(language, "foodVat")}</span><b>{money(bill.foodVatAmount, language)}</b></div>}
    {bill.alcoholVatAmount > 0 && <div><span>{tr(language, "alcoholVat")}</span><b>{money(bill.alcoholVatAmount, language)}</b></div>}
    {bill.serviceChargeAmount > 0 && <div><span>{bill.serviceChargeName || tr(language, "serviceCharge")}</span><b>{money(bill.serviceChargeAmount, language)}</b></div>}
    <div className="billGrandTotal"><span>{amountLabel}</span><b>{money(bill.totalAmount, language)}</b></div>
  </div>;
}
