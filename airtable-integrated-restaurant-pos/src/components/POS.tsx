import { useEffect, useMemo, useState } from "react";
import type { CartLine, MenuItem, Order, Staff } from "../types";
import { fetchMenu, submitOrder } from "../lib/airtable";
import OrderSuccess from "./OrderSuccess";
import { formatPhp } from "../utils/money";
import ClockStatus from "./ClockStatus";

type Props = {
  staff: Staff;
  onLogout: () => void;
  onOpenDashboard: () => void;
  onOpenSetup: () => void;
};

type OrderType = "Dine-in" | "Takeaway" | "Delivery";

export default function POS({
  staff,
  onLogout,
  onOpenDashboard,
  onOpenSetup,
}: Props) {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<string>("All");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("Dine-in");
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<Order["paymentMethod"]>(
    "Cash"
  );
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  const reload = async () => {
    setLoading(true);
    setError("");
    try {
      const items = await fetchMenu();
      setMenu(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load menu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    menu.forEach((m) => set.add(m.category));
    return ["All", ...Array.from(set)];
  }, [menu]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu.filter((m) => {
      if (!m.available) return false;
      if (activeCat !== "All" && m.category !== activeCat) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menu, query, activeCat]);

  const addToCart = (item: MenuItem) => {
    setCart((c) => {
      const existing = c.find((l) => l.item.id === item.id);
      if (existing) {
        return c.map((l) =>
          l.item.id === item.id ? { ...l, qty: l.qty + 1 } : l
        );
      }
      return [...c, { item, qty: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((c) =>
      c
        .map((l) =>
          l.item.id === id ? { ...l, qty: Math.max(0, l.qty + delta) } : l
        )
        .filter((l) => l.qty > 0)
    );
  };

  const setQty = (id: string, qty: number) => {
    setCart((c) => c.filter((l) => l.item.id !== id).concat(qty > 0 ? [{ item: c.find((l) => l.item.id === id)!.item, qty }] : []));
  };

  const removeItem = (id: string) =>
    setCart((c) => c.filter((l) => l.item.id !== id));

  const clearCart = () => {
    setCart([]);
    setNotes("");
    setTableNumber("");
    setCustomerName("");
  };

  const subtotal = cart.reduce((s, l) => s + l.item.price * l.qty, 0);
  const totalItems = cart.reduce((s, l) => s + l.qty, 0);

  const generateOrderNumber = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const rand = Math.floor(Math.random() * 90 + 10);
    return (
      pad(now.getHours()) +
      pad(now.getMinutes()) +
      "-" +
      pad(rand)
    );
  };

  const handleSubmit = async () => {
    if (cart.length === 0) return;
    if (orderType === "Dine-in" && !tableNumber.trim()) {
      alert("Please enter a table number.");
      return;
    }
    setSubmitting(true);
    const order: Order = {
      orderNumber: generateOrderNumber(),
      staffCode: staff.code,
      staffName: staff.name,
      items: cart.map((l) => ({
        name: l.item.name,
        qty: l.qty,
        price: l.item.price,
        subtotal: l.item.price * l.qty,
        note: l.note,
      })),
      subtotal,
      total: subtotal,
      paymentMethod,
      customerName,
      orderType,
      tableNumber,
      notes,
      timestamp: new Date().toISOString(),
      status: "Pending",
    };
    try {
      await submitOrder(order);
      setLastOrder(order);
      clearCart();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to submit order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-neutral-50">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-white">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 11l18-8v18l-18-8z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-neutral-900">
              {staff.name}
            </p>
            <p className="text-[11px] text-neutral-500">
              Code {staff.code} · {staff.role === "admin" ? "Manager" : "Staff"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <ClockStatus staff={staff} />
          <button
            onClick={onOpenDashboard}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Dashboard
          </button>
          {staff.role === "admin" && (
            <button
              onClick={onOpenSetup}
              className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
              title="Airtable settings"
            >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            </button>
          )}
          <button
            onClick={onLogout}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Main layout */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_380px]">
        {/* Menu side */}
        <div className="flex min-h-0 flex-col overflow-hidden border-r border-neutral-200 bg-white">
          <div className="space-y-3 border-b border-neutral-200 p-5">
            <h2 className="text-xl font-semibold tracking-tight text-neutral-900">
              New order
            </h2>
            <div className="relative">
              <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search menu..."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2.5 pl-9 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setActiveCat(c)}
                  className={
                    "rounded-full px-3 py-1 text-xs font-medium transition " +
                    (activeCat === c
                      ? "bg-neutral-900 text-white"
                      : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200")
                  }
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {loading ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-32 animate-pulse rounded-xl bg-neutral-100"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
                <button
                  onClick={reload}
                  className="ml-2 underline"
                >
                  Retry
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex h-40 items-center justify-center text-sm text-neutral-400">
                No items match your search.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {filtered.map((item) => {
                  const inCart = cart.find((l) => l.item.id === item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => addToCart(item)}
                      className="group relative flex flex-col items-start gap-2 rounded-xl border border-neutral-200 bg-white p-3 text-left transition hover:border-neutral-900 hover:shadow-sm"
                    >
                      <div className="flex h-16 w-full items-center justify-center rounded-lg bg-neutral-50 text-3xl">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full rounded-lg object-cover"
                          />
                        ) : (
                          item.emoji || "🍽"
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="line-clamp-1 text-sm font-medium text-neutral-900">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {item.category}
                        </p>
                      </div>
                      <div className="flex w-full items-center justify-between">
                        <span className="text-sm font-semibold text-neutral-900">
                          {formatPhp(item.price)}
                        </span>
                        {inCart && (
                          <span className="rounded-full bg-neutral-900 px-1.5 py-0.5 text-[10px] font-medium text-white">
                            ×{inCart.qty}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Cart side */}
        <div className="flex min-h-0 flex-col bg-white">
          <div className="border-b border-neutral-200 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-neutral-900">Cart</h3>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-[11px] font-medium text-neutral-500 hover:text-red-600"
                >
                  Clear
                </button>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-neutral-500">
              {totalItems} item{totalItems === 1 ? "" : "s"}
            </p>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            {/* Order details */}
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-1.5">
                {(["Dine-in", "Takeaway", "Delivery"] as OrderType[]).map(
                  (t) => (
                    <button
                      key={t}
                      onClick={() => setOrderType(t)}
                      className={
                        "rounded-lg py-2 text-xs font-medium transition " +
                        (orderType === t
                          ? "bg-neutral-900 text-white"
                          : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200")
                      }
                    >
                      {t}
                    </button>
                  )
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {orderType === "Dine-in" && (
                  <input
                    type="text"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="Table #"
                    className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                )}
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer (optional)"
                  className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>
            </div>

            {/* Cart lines */}
            <div className="space-y-1.5">
              {cart.length === 0 ? (
                <div className="flex h-32 flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 text-center">
                  <p className="text-xs text-neutral-400">
                    Tap items to add them
                  </p>
                </div>
              ) : (
                cart.map((line) => (
                  <div
                    key={line.item.id}
                    className="rounded-xl border border-neutral-200 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-neutral-900">
                          {line.item.name}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {formatPhp(line.item.price)}
                        </p>
                      </div>
                      <button
                        onClick={() => removeItem(line.item.id)}
                        className="text-neutral-400 hover:text-red-600"
                        aria-label="Remove"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" />
                          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        </svg>
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-lg border border-neutral-200">
                        <button
                          onClick={() => updateQty(line.item.id, -1)}
                          className="px-2.5 py-1 text-sm text-neutral-700 hover:bg-neutral-100"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          value={line.qty}
                          onChange={(e) =>
                            setQty(line.item.id, Number(e.target.value) || 0)
                          }
                          className="w-8 bg-transparent text-center text-sm font-medium text-neutral-900 focus:outline-none"
                        />
                        <button
                          onClick={() => updateQty(line.item.id, 1)}
                          className="px-2.5 py-1 text-sm text-neutral-700 hover:bg-neutral-100"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-neutral-900">
                        {formatPhp(line.item.price * line.qty)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Notes */}
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Order notes (optional)"
              rows={2}
              className="w-full resize-none rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />

            {/* Payment */}
            <div>
              <p className="mb-1.5 text-[11px] font-medium text-neutral-600">
                Payment method
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(["Cash", "Card", "E-wallet"] as Order["paymentMethod"][]).map(
                  (p) => (
                    <button
                      key={p}
                      onClick={() => setPaymentMethod(p)}
                      className={
                        "rounded-lg py-2 text-xs font-medium transition " +
                        (paymentMethod === p
                          ? "bg-neutral-900 text-white"
                          : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200")
                      }
                    >
                      {p}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-neutral-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="text-neutral-500">Total</span>
              <span className="text-xl font-semibold text-neutral-900">
                {formatPhp(subtotal)}
              </span>
            </div>
            <button
              onClick={handleSubmit}
              disabled={cart.length === 0 || submitting}
              className="w-full rounded-xl bg-neutral-900 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
            >
              {submitting
                ? "Placing order..."
                : cart.length === 0
                  ? "Cart is empty"
                  : `Place order · ${formatPhp(subtotal)}`}
            </button>
          </div>
        </div>
      </div>

      {lastOrder && (
        <OrderSuccess
          order={lastOrder}
          onNewOrder={() => setLastOrder(null)}
        />
      )}
    </div>
  );
}
