"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { categoryName, extraCopy, tr } from "./i18n";
import type { Language } from "./i18n";
import { displayProductName, formatMoney, isVisibleMenuProduct, menuAvailabilityRank } from "./orderRules";
import { languages, copy, uiCopy } from "./copy";
import { customerRequest } from "./api";
import { resolveImageUrl } from "../../config/api";
import type { Category, Product, Table, CartItem, SePayPayment, CustomerOrder, BillSnapshot } from "./types";
import ThemeSwitcher from "../../components/theme/ThemeSwitcher";
import Icon from "./components/Icon";
import Welcome from "./components/Welcome";
import CheckoutModal from "./components/CheckoutModal";
import PaymentModal from "./components/PaymentModal";
import ItemModal from "./components/ItemModal";
import Drawer from "./components/Drawer";
import Empty from "./components/Empty";
import Preferences from "./components/Preferences";
import QrScanner from "./components/QrScanner";

const money = formatMoney;
const productName = displayProductName;

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [table, setTable] = useState<Table | null>(null);
  const [tableId, setTableId] = useState<number | null>(null);
  const [tableSession, setTableSession] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [serviceTab, setServiceTab] = useState<"cart" | "orders">("cart");
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [allergyAsked, setAllergyAsked] = useState(false);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [courseTiming, setCourseTiming] = useState<"ALL_NOW" | "SHARE" | "SAME_TIME">("ALL_NOW");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [payment, setPayment] = useState<SePayPayment | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [bill, setBill] = useState<BillSnapshot | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);

  // Screen action: runs the notify step. It reads page state, may call the backend, and updates the UI state.
  const notify = (text: string, error = false) => {
    setToast({ text, error });
    window.setTimeout(() => setToast(null), 3500);
  };

  const syncGuestPreferences = useCallback(async (nextLanguage: Language, nextAllergies: string[]) => {
    if (!tableSession) return;
    const response = await customerRequest(`/tables/customer/preferences`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-table-session": tableSession },
      body: JSON.stringify({ language: nextLanguage, allergies: nextAllergies }),
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || "Could not save guest preferences.");
  }, [tableSession]);

  const loadMenu = useCallback(async () => {
    try {
      const [productResponse, categoryResponse] = await Promise.all([
        customerRequest(`/products/public`),
        customerRequest(`/categories`),
      ]);
      if (!productResponse.ok || !categoryResponse.ok) throw new Error("Unable to load menu");
      const [productJson, categoryJson] = await Promise.all([
        productResponse.json(), categoryResponse.json(),
      ]);
      setProducts((productJson.data || []).map((product: Product) => ({ ...product, imageUrl: resolveImageUrl(product.imageUrl) })));
      setCategories(categoryJson.data || []);
    } catch {
      notify("Could not connect to the restaurant server.", true);
    } finally {
      setLoading(false);
    }
  }, []);

  const joinTable = useCallback(async (scannedValue?: string) => {
    const params = new URLSearchParams(window.location.search);
    let qrCode = scannedValue || params.get("qr") || "";
    if (qrCode.includes("?")) {
      try { qrCode = new URL(qrCode).searchParams.get("qr") || ""; } catch { /* scanner may return the raw table code */ }
    }
    if (!qrCode) {
      setSessionError("");
      return;
    }
    try {
      const response = await customerRequest(`/tables/customer/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrCode }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.message || "This table is not open.");
      setTable(json.data.table);
      if (json.data.table.guestLanguage && copy[json.data.table.guestLanguage as Language]) {
        setLanguage(json.data.table.guestLanguage as Language);
      }
      setAllergies(json.data.table.guestAllergies || []);
      setTableId(json.data.table.id);
      setTableSession(json.data.token);
      setSessionError("");
      window.history.replaceState({}, "", `?qr=${encodeURIComponent(qrCode)}`);
      setAllergyAsked(false);
      setWelcomeOpen(true);
      setPreferencesOpen(false);
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : "Unable to join this table.");
    }
  }, []);

  const loadOrders = useCallback(async () => {
    if (!tableId) return;
    try {
      const response = await customerRequest(`/orders/customer/table/${tableId}`, {
        headers: { "x-table-session": tableSession },
      });
      if (!response.ok) return;
      const json = await response.json();
      setOrders(json.data?.orders || []);
    } catch { /* keep the last visible state */ }
  }, [tableId, tableSession]);

  const loadBill = useCallback(async () => {
    if (!tableSession) return null;
    const response = await customerRequest(`/payments/customer/bill`, {
      headers: { "x-table-session": tableSession },
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || "Unable to load your bill.");
    setBill(json.data);
    return json.data as BillSnapshot;
  }, [tableSession]);

  useEffect(() => {
    const initialLoad = window.setTimeout(loadMenu, 0);
    return () => window.clearTimeout(initialLoad);
  }, [loadMenu]);
  useEffect(() => {
    const initialJoin = window.setTimeout(joinTable, 0);
    return () => window.clearTimeout(initialJoin);
  }, [joinTable]);
  useEffect(() => {
    if (!tableId || !tableSession) return;
    const initialSync = window.setTimeout(loadOrders, 0);
    const timer = window.setInterval(loadOrders, 5000);
    return () => {
      window.clearTimeout(initialSync);
      window.clearInterval(timer);
    };
  }, [tableId, tableSession, loadOrders]);

  useEffect(() => {
    if (!checkoutOpen || !tableSession) return;
    const timer = window.setInterval(() => {
      loadBill().catch(() => undefined);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [checkoutOpen, tableSession, loadBill]);

  useEffect(() => {
    if (!tableSession) return;
    let timer = 0;
    // Screen action: runs the expire step. It reads page state, may call the backend, and updates the UI state.
    const expire = () => {
      setTableSession("");
      setTable(null);
      setTableId(null);
      setCart([]);
      setOrders([]);
      setBill(null);
      setPayment(null);
      setCheckoutOpen(false);
      setWelcomeOpen(false);
      window.history.replaceState({}, "", window.location.pathname);
      setSessionError(copy[language].timeout);
    };
    // Screen action: removes, closes, or resets reset. It reads page state, may call the backend, and updates the UI state.
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(expire, 5 * 60 * 1000);
    };
    const events = ["pointerdown", "keydown", "touchstart", "scroll"];
    events.forEach(event => window.addEventListener(event, reset, { passive: true }));
    reset();
    return () => {
      window.clearTimeout(timer);
      events.forEach(event => window.removeEventListener(event, reset));
    };
  }, [tableSession, language]);

  const visibleProducts = useMemo(() => products.filter((product) => {
    if (!isVisibleMenuProduct(product)) return false;
    const matchesCategory = category === "all" || product.categoryId === Number(category);
    const text = `${productName(product)} ${product.description || ""}`.toLowerCase();
    return matchesCategory && text.includes(query.toLowerCase());
  }).sort((a, b) => {
    return menuAvailabilityRank(a) - menuAvailabilityRank(b) || productName(a).localeCompare(productName(b));
  }), [products, category, query]);

  const matchingAllergies = useCallback((product: Product) => {
    const ingredientText = (product.allergenIngredients || []).join(" ").toLowerCase();
    const aliases: Record<string, string[]> = {
      Dairy: ["milk", "cream", "cheese", "butter", "burrata", "parmesan"],
      Gluten: ["wheat", "flour", "bread", "pasta", "noodle"],
      Peanuts: ["peanut"],
      "Tree nuts": ["nut", "almond", "cashew", "walnut", "pistachio"],
      Shellfish: ["shrimp", "prawn", "crab", "lobster", "clam", "mussel", "oyster", "calamari"],
      Eggs: ["egg", "mayonnaise"],
      Fish: ["fish", "salmon", "tuna", "anchovy"],
      Soy: ["soy", "tofu"],
      Sesame: ["sesame", "tahini"],
      Mustard: ["mustard"],
      Celery: ["celery"],
      Sulphites: ["sulphite", "sulfite", "wine"],
    };
    return allergies.filter(allergy => (aliases[allergy] || []).some(term => ingredientText.includes(term)));
  }, [allergies]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  // Screen action: creates or starts add. It reads page state, may call the backend, and updates the UI state.
  const add = (product: Product, quantity = 1, note = "") => {
    if (product.status !== "In Stock" || product.remainingQty === 0) {
      notify(`${productName(product)} · ${tr(language, "soldOutToday")}`, true);
      return;
    }
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      const nextQty = (existing?.quantity || 0) + quantity;
      if (product.remainingQty != null && nextQty > product.remainingQty) {
        notify(`${product.remainingQty} ${tr(language, "portionsLeft")}`, true);
        return current;
      }
      return existing
        ? current.map((item) => item.id === product.id ? { ...item, quantity: nextQty, note: note || item.note } : item)
        : [...current, { ...product, quantity, note }];
    });
    setSelected(null);
    notify(`${tr(language, "add")}: ${productName(product)}`);
  };

  // Screen action: changes and saves update quantity. It reads page state, may call the backend, and updates the UI state.
  const updateQuantity = (id: number, delta: number) => {
    setCart((current) => current.flatMap((item) => {
      if (item.id !== id) return [item];
      const quantity = item.quantity + delta;
      if (quantity <= 0) return [];
      if (item.remainingQty != null && quantity > item.remainingQty) {
        notify(`${item.remainingQty} ${tr(language, "portionsLeft")}`, true);
        return [item];
      }
      return [{ ...item, quantity }];
    }));
  };

  // Screen action: runs the place order step. It reads page state, may call the backend, and updates the UI state.
  const placeOrder = async () => {
    if (!tableId || !tableSession) return notify(tr(language, "scanBeforeOrder"), true);
    if (!cart.length) return;
    setSending(true);
    try {
      const response = await customerRequest(`/orders/customer`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-table-session": tableSession },
        body: JSON.stringify({
          tableId,
          courseTiming,
          items: cart.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
            note: [item.note, allergies.length ? `Dietary alert: ${allergies.join(", ")}` : ""].filter(Boolean).join(" · "),
          })),
        }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.message || tr(language, "orderFailed"));
      setCart([]);
      setServiceOpen(true);
      setServiceTab("orders");
      await Promise.all([loadMenu(), loadOrders()]);
      notify(tr(language, "orderSent"));
    } catch (error) {
      notify(error instanceof Error ? error.message : tr(language, "orderFailed"), true);
    } finally {
      setSending(false);
    }
  };

  // Screen action: creates or starts start payment. It reads page state, may call the backend, and updates the UI state.
  const startPayment = async () => {
    if (!tableSession) return notify(tr(language, "scanBeforePay"), true);
    setPaymentLoading(true);
    try {
      const response = await customerRequest(`/payments/sepay/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-table-session": tableSession },
        body: JSON.stringify({ tableId }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.message || tr(language, "paymentCreateFailed"));
      setPayment(json.data);
    } catch (error) {
      notify(error instanceof Error ? error.message : tr(language, "paymentCreateFailed"), true);
    } finally {
      setPaymentLoading(false);
    }
  };

  // Screen action: creates or starts open checkout. It reads page state, may call the backend, and updates the UI state.
  const openCheckout = async () => {
    try {
      await loadBill();
      setServiceOpen(false);
      setCheckoutOpen(true);
    } catch (error) {
      notify(error instanceof Error ? error.message : tr(language, "billLoadFailed"), true);
    }
  };

  // Screen action: changes and saves apply voucher. It reads page state, may call the backend, and updates the UI state.
  const applyVoucher = async (code: string) => {
    const response = await customerRequest(`/payments/customer/voucher`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-table-session": tableSession },
      body: JSON.stringify({ code }),
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.message || tr(language, "voucherError"));
    setBill(json.data);
    notify(`Voucher ${json.data.voucherCode} applied.`);
  };

  useEffect(() => {
    if (!payment || payment.status !== "Pending") return;
    const timer = window.setInterval(async () => {
      try {
        const response = await customerRequest(`/payments/sepay/${encodeURIComponent(payment.reference)}/status`, {
          headers: { 'x-payment-token': payment.clientToken },
          cache: 'no-store',
        });
        if (!response.ok) return;
        const json = await response.json();
        const next = json.data;
        setPayment((current) => current ? { ...current, ...next } : current);
        if (next.status === "Paid") {
          setServiceOpen(false);
          notify(tr(language, "paymentConfirmed"));
        }
      } catch { /* keep polling until the payment expires */ }
    }, 2000);
    return () => window.clearInterval(timer);
  }, [language, payment]);

  if (!tableSession || !table) {
    return <QrScanner
      error={sessionError}
      onScan={value => joinTable(value)}
      onRetry={() => setSessionError("")}
    />;
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Maison Lucas home">
          <span className="brandMark">MR</span>
          <span><b>MAISON LUCAS</b><small>{tr(language, "restaurantSubtitle")}</small></span>
        </a>
        <nav>
          <a className="active" href="#menu">{copy[language].menu}</a>
          <button onClick={() => setPreferencesOpen(true)}>{copy[language].dietary}</button>
          <button onClick={() => { setServiceOpen(true); setServiceTab("orders"); loadOrders(); }}>{copy[language].myOrder}</button>
        </nav>
        <div className="headerActions">
          <ThemeSwitcher />
          <select className="languageSelect" value={language} onChange={event => {
            const nextLanguage = event.target.value as Language;
            setLanguage(nextLanguage);
            syncGuestPreferences(nextLanguage, allergies).catch(() => notify(tr(nextLanguage, "syncLanguageError"), true));
          }} aria-label={tr(language, "chooseLanguage")}>
            {languages.map(item => <option value={item.code} key={item.code}>{item.label}</option>)}
          </select>
          <div className="tablePicker"><span>{table ? table.name : sessionError ? tr(language, "qrRequired") : tr(language, "joiningTable")}</span></div>
          <button className="cartButton combinedOrderButton" onClick={() => { setServiceOpen(true); setServiceTab(cartCount ? "cart" : "orders"); loadOrders(); }} aria-label={`${copy[language].cart} / ${copy[language].myOrder}`}>
            <Icon name="cart" /><span>{copy[language].cart} · {copy[language].myOrder}</span>{(cartCount + orders.length) > 0 && <em>{cartCount + orders.length}</em>}
          </button>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="heroContent">
          <p className="eyebrow">{tr(language, "chefToday")}</p>
          <h1>{uiCopy[language].hero}</h1>
          <p>{uiCopy[language].heroText}</p>
          <a className="primaryButton" href="#menu">{uiCopy[language].explore} <Icon name="chevron" size={18} /></a>
        </div>
        <div className="heroPlate" aria-hidden>
          <div className="plate"><span>✦</span></div>
          <p>{tr(language, "pairing")}</p>
        </div>
      </section>

      <section className="menuSection" id="menu">
        <div className="sectionHeading">
          <div><p className="eyebrow">{copy[language].menu}</p><h2>{uiCopy[language].choose}</h2></div>
          <div className="search"><Icon name="search" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={uiCopy[language].search} /></div>
        </div>
        <div className="categoryRow">
          <button className={category === "all" ? "active" : ""} onClick={() => setCategory("all")}>{uiCopy[language].all}</button>
          {categories.map((item) => <button key={item.id} className={category === String(item.id) ? "active" : ""} onClick={() => setCategory(String(item.id))}>{categoryName(language, item.name)}</button>)}
        </div>

        {loading ? <div className="loadingGrid">{[1,2,3,4,5,6].map((n) => <div className="skeleton" key={n} />)}</div> :
          <div className="menuGrid">
            {visibleProducts.map((product, index) => {
              const soldOut = product.status !== "In Stock" || product.remainingQty === 0;
              const allergyMatches = matchingAllergies(product);
              return <article className={`dishCard ${soldOut ? "soldOut" : ""}`} key={product.id} onClick={() => !soldOut && setSelected(product)}>
                <div className={`dishImage tone${index % 6}`} style={product.imageUrl ? { backgroundImage: `url("${product.imageUrl}")` } : undefined}>
                  {!product.imageUrl && <span>{["✦","❦","◇","✧","◈","❧"][index % 6]}</span>}
                  {product.remainingQty != null && <strong className="stockBadge">{product.remainingQty}<small>{tr(language, "left")}</small></strong>}
                  {soldOut && <span className="soldBadge">{tr(language, "soldOutToday")}</span>}
                  {!!allergyMatches.length && <span className="allergyRibbon">{tr(language, "allergy")} · {allergyMatches.map(item => extraCopy[language][item as keyof typeof extraCopy.en] || item).join(" / ")}</span>}
                </div>
                <div className="dishBody">
                  <p className="dishCategory">{categoryName(language, product.category?.name)}</p>
                  <h3>{productName(product)}</h3>
                  <p>{product.description || tr(language, "defaultDescription")}</p>
                  <div><b>{money(product.price, language)}</b><button disabled={soldOut} aria-label={`Add ${productName(product)}`} onClick={(event) => { event.stopPropagation(); add(product); }}><Icon name="plus" /></button></div>
                </div>
              </article>;
            })}
          </div>}
      </section>

      <section className="promise">
        <Icon name="leaf" size={28} /><div><p className="eyebrow">MAISON LUCAS</p><h2>{uiCopy[language].promise}</h2></div>
        <p>{tr(language, "localPromise")}</p>
      </section>

      <footer><span>MAISON LUCAS</span><p>{tr(language, "allergyFooter")}</p><b>{table ? `${tr(language, "orderingFor")} ${table.name}` : tr(language, "selectTable")}</b></footer>

      {selected && <ItemModal product={selected} language={language} onClose={() => setSelected(null)} onAdd={add} />}
      {serviceOpen && <Drawer title={`${copy[language].cart} & ${copy[language].myOrder}`} subtitle={table?.name || tr(language, "noTable")} onClose={() => setServiceOpen(false)}>
        <div className="serviceTabs">
          <button className={serviceTab === "cart" ? "active" : ""} onClick={() => setServiceTab("cart")}><Icon name="cart" />{copy[language].cart}<em>{cartCount}</em></button>
          <button className={serviceTab === "orders" ? "active" : ""} onClick={() => { setServiceTab("orders"); loadOrders(); }}><Icon name="receipt" />{copy[language].myOrder}<em>{orders.reduce((sum, order) => sum + order.items.length, 0)}</em></button>
        </div>
        {serviceTab === "cart" && (!cart.length ? <Empty icon="cart" title={uiCopy[language].emptyCart} text={uiCopy[language].explore} /> :
          <>
            <div className="cartList">{cart.map((item) => <div className="cartItem" key={item.id}>
              <div><h4>{productName(item)}</h4><p>{money(item.price, language)} {tr(language, "each")}</p></div>
              <div className="stepper"><button onClick={() => updateQuantity(item.id, -1)}><Icon name="minus" size={16} /></button><b>{item.quantity}</b><button onClick={() => updateQuantity(item.id, 1)}><Icon name="plus" size={16} /></button></div>
              <strong>{money(item.price * item.quantity, language)}</strong>
            </div>)}</div>
            <button className="dietAlert" onClick={() => setPreferencesOpen(true)}><Icon name="leaf" /><span><b>{copy[language].dietary}</b><small>{allergies.length ? allergies.map(item => extraCopy[language][item as keyof typeof extraCopy.en] || item).join(", ") : tr(language, "addDietary")}</small></span><Icon name="chevron" /></button>
            <div className="courseChoice"><b>{tr(language, "serveDishes")}</b><div>{(["ALL_NOW","SHARE","SAME_TIME"] as const).map(value => <button className={courseTiming === value ? "active" : ""} onClick={() => setCourseTiming(value)} key={value}>{tr(language, value === "ALL_NOW" ? "allNow" : value === "SHARE" ? "share" : "sameTime")}</button>)}</div></div>
            <div className="cartFooter"><div><span>{uiCopy[language].total}</span><strong>{money(cartTotal, language)}</strong></div><button className="primaryButton full" disabled={sending} onClick={placeOrder}>{sending ? "..." : uiCopy[language].placeOrder} <Icon name="chevron" /></button></div>
          </>)}
        {serviceTab === "orders" && (!orders.length ? <Empty icon="receipt" title={uiCopy[language].emptyOrder} text={uiCopy[language].emptyOrder} /> :
          <div className="orderList">{orders.flatMap((order) => order.items.map((item) => <div className="orderItem" key={item.id}>
            <span>{item.quantity}</span><div><h4>{productName(item.product)}</h4><p>{item.note || tr(language, "noRequest")}</p></div><em>{extraCopy[language][item.status.toLowerCase() as keyof typeof extraCopy.en] || item.status}</em><strong>{money(item.price * item.quantity, language)}</strong>
          </div>))}<div className="orderTotal"><span>{tr(language, "currentTotal")}</span><b>{money(orders.reduce((sum, order) => sum + Number(order.totalPrice), 0), language)}</b></div>
            <button className="primaryButton full" disabled={paymentLoading} onClick={openCheckout}>{paymentLoading ? tr(language, "preparingPayment") : copy[language].pay} <Icon name="chevron" /></button>
          </div>)}
      </Drawer>}

      {welcomeOpen && <Welcome tableName={table.name} language={language} onContinue={async nextLanguage => {
        setLanguage(nextLanguage);
        try {
          await syncGuestPreferences(nextLanguage, []);
          setWelcomeOpen(false);
          setPreferencesOpen(true);
        } catch (error) {
          notify(error instanceof Error ? error.message : tr(nextLanguage, "saveLanguageError"), true);
        }
      }} />}
      {checkoutOpen && bill && <CheckoutModal bill={bill} language={language} loading={paymentLoading} onApplyVoucher={applyVoucher} onPay={startPayment} onClose={() => setCheckoutOpen(false)} />}
      {payment && <PaymentModal payment={payment} language={language} onClose={() => payment.status === "Pending" ? setPayment(null) : window.location.assign(window.location.origin)} />}
      {preferencesOpen && <Preferences language={language} selected={allergies} required={!allergyAsked} onClose={() => allergyAsked && setPreferencesOpen(false)} onSave={async items => {
        try {
          await syncGuestPreferences(language, items);
          setAllergies(items);
          setAllergyAsked(true);
          setPreferencesOpen(false);
          notify(items.length ? tr(language, "preferencesSaved") : tr(language, "noAllergiesSelected"));
        } catch (error) {
          notify(error instanceof Error ? error.message : tr(language, "preferenceSaveFailed"), true);
        }
      }} />}
      {toast && <div className={`toast ${toast.error ? "error" : ""}`}><Icon name={toast.error ? "close" : "check"} />{toast.text}</div>}
    </main>
  );
}
