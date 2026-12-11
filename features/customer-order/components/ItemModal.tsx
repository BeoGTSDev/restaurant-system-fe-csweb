"use client";
import { useState } from "react";
import { categoryName, tr } from "../i18n";
import type { Language } from "../i18n";
import { displayProductName, formatMoney } from "../orderRules";
import type { Product } from "../types";
import Icon from "./Icon";

const money = formatMoney;
const productName = displayProductName;

export default function ItemModal({ product, language, onClose, onAdd }: { product: Product; language: Language; onClose: () => void; onAdd: (p: Product, q: number, note: string) => void }) {
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  return <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div className="itemModal">
      <button className="closeButton" onClick={onClose}><Icon name="close" /></button>
      <div className="modalImage" style={product.imageUrl ? { backgroundImage: `url("${product.imageUrl}")` } : undefined}><span>✦</span></div>
      <div className="modalBody"><p className="eyebrow">{categoryName(language, product.category?.name)}</p><h2>{productName(product)}</h2><p>{product.description}</p>
        {product.remainingQty != null && <div className="remaining"><b>{product.remainingQty}</b><span>{tr(language, "portionsLeft")}</span></div>}
        <label>{tr(language, "specialRequest")}<textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr(language, "notePlaceholder")} /></label>
        <div className="modalAction"><div className="stepper large"><button onClick={() => setQuantity(Math.max(1, quantity - 1))}><Icon name="minus" /></button><b>{quantity}</b><button onClick={() => setQuantity(Math.min(product.remainingQty ?? 99, quantity + 1))}><Icon name="plus" /></button></div>
          <button className="primaryButton" onClick={() => onAdd(product, quantity, note)}>{tr(language, "add")} · {money(product.price * quantity, language)}</button></div>
      </div>
    </div>
  </div>;
}
