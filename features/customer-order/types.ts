import type { Language } from "./i18n";

export type Category = { id: number; name: string };
export type Product = {
  id: number;
  name: string;
  displayName?: string | null;
  description?: string;
  price: number;
  imageUrl?: string | null;
  categoryId: number;
  category?: { name: string };
  status: string;
  remainingQty?: number | null;
  allergenIngredients?: string[];
};
export type Table = { id: number; name: string; status: string; zone?: { name: string }; guestLanguage?: Language | null; guestAllergies?: string[] };
export type CartItem = Product & { quantity: number; note: string };
export type SePayPayment = {
  reference: string;
  amount: number;
  status: "Pending" | "Paid" | "Failed" | "Expired";
  expiresAt: string;
  accountNumber: string;
  accountName: string;
  qrUrl: string;
  clientToken: string;
  failureReason?: string;
  receiptId?: number;
};
export type OrderItem = {
  id: number;
  quantity: number;
  price: number;
  note?: string;
  status: string;
  product: Product;
};
export type CustomerOrder = { id: number; totalPrice: number; items: OrderItem[] };
export type BillSnapshot = {
  subtotal: number;
  voucherCode?: string | null;
  voucherDiscountAmount: number;
  billDiscountPercent: number;
  billDiscountAmount: number;
  billDiscountReason?: string | null;
  discountAmount: number;
  discountedSubtotal: number;
  foodVatAmount: number;
  alcoholVatAmount: number;
  serviceChargeAmount: number;
  serviceChargeName?: string | null;
  totalAmount: number;
};
