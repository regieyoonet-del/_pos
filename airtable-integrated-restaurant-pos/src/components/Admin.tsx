import { useEffect, useMemo, useState } from "react";
import type { Order, Staff } from "../types";
import { fetchOrders, updateOrderStatus } from "../lib/airtable";
import { formatPhp } from "../utils/money";
import MenuManager from "./MenuManager";
import DailySalesSummary from "./DailySalesSummary";
import StaffManager from "./StaffManager";

type Tab = "sales" | "orders" | "products" | "staff";

type Props = {
  staff: Staff;
  onBack: () => void;
  onOpenSetup: () => void;
  onLogout: () => void;
};

export default function Admin({ staff, onBack, onOpenSetup, onLogout }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterStaff, setFilterStaff] = useState<string>("All");
  const [filterStatus, setFilterStatus] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("sales");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchOrders();
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const staffList = useMemo(() => {
    const set = new Set<string>();
    orders.forEach((o) => set.add(o.staffName || o.staffCode));
    return Array.from(set);
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filterStaff !== "All" && o.staffName !== filterStaff) return false;
      if (filterStatus !== "All" && o.status !== filterStatus) return false;
      if (
        q &&
        !o.orderNumber.toLowerCase().includes(q) &&
        !o.staffName.toLowerCase().includes(q) &&
        !o.items.some((i) => i.name.toLowerCase().includes(q))
      )
        return false;
      return true;
    });
  }, [orders, filterStaff, filterStatus, search]);

  const totalSales = filtered.reduce((s, o) => s + o.total, 0);
  const totalOrders = filtered.length;

  const handleStatusChange = async (id: string, status: Order["status"]) => {
    try {
      await updateOrderStatus(id, status);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === id || o.orderNumber === id ? { ...o, status } : o
        )
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update status.");
    }
  };

  const fmtDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Top bar */}
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
            aria-label="Back"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5" />
              <path d="M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <p className="text-sm font-semibold text-neutral-900">
              Admin Dashboard
            </p>
            <p className="text-[11px] text-neutral-500">
              Logged in as {staff.name}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onOpenSetup}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Settings
          </button>
          <button
            onClick={load}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Refresh
          </button>
          <button
            onClick={onLogout}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-6xl p-5">
        {/* Tabs */}
        <div className="mb-5 flex gap-1 rounded-xl border border-neutral-200 bg-white p-1">
          <TabButton
            active={activeTab === "sales"}
            onClick={() => setActiveTab("sales")}
            label="Sales Report"
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3v18h18" />
                <path d="M7 14l4-4 4 4 5-5" />
              </svg>
            }
          />
          <TabButton
            active={activeTab === "orders"}
            onClick={() => setActiveTab("orders")}
            label="Orders"
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11H3v10h6V11z" />
                <path d="M15 3h6v18h-6V3z" />
                <path d="M3 3h18" />
              </svg>
            }
          />
          <TabButton
            active={activeTab === "products"}
            onClick={() => setActiveTab("products")}
            label="Products"
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 7h-3V4a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v3H4a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1z" />
                <path d="M9 7V3h6v4" />
              </svg>
            }
          />
          <TabButton
            active={activeTab === "staff"}
            onClick={() => setActiveTab("staff")}
            label="Staff"
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            }
          />
        </div>

        {/* Sales Report Tab */}
        {activeTab === "sales" && <DailySalesSummary orders={orders} />}

        {/* Orders Tab */}
        {activeTab === "orders" && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Orders" value={totalOrders.toString()} />
              <Stat label="Total sales" value={formatPhp(totalSales)} />
              <Stat
                label="Avg. ticket"
                value={
                  totalOrders === 0
                    ? formatPhp(0)
                    : formatPhp(totalSales / totalOrders)
                }
              />
              <Stat
                label="Staff active"
                value={staffList.length.toString()}
              />
            </div>

        {/* Filters */}
        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-white p-3">
          <div className="relative flex-1 min-w-[180px]">
            <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search orders, staff, items..."
              className="w-full rounded-lg border border-neutral-200 bg-white py-2 pl-8 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>
          <select
            value={filterStaff}
            onChange={(e) => setFilterStaff(e.target.value)}
            className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
          >
            <option value="All">All staff</option>
            {staffList.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
          >
            <option value="All">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Preparing">Preparing</option>
            <option value="Ready">Ready</option>
            <option value="Completed">Completed</option>
            <option value="Voided">Voided</option>
          </select>
        </div>

        {/* Orders table */}
        <div className="mt-4 overflow-hidden rounded-xl border border-neutral-200 bg-white">
          {loading ? (
            <div className="p-10 text-center text-sm text-neutral-400">
              Loading orders...
            </div>
          ) : error ? (
            <div className="p-6 text-sm text-red-700">
              {error}{" "}
              <button onClick={load} className="underline">
                Retry
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-neutral-400">
              No orders found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Staff</th>
                    <th className="px-4 py-3 font-medium">Items</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Payment</th>
                    <th className="px-4 py-3 font-medium">Total</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filtered.map((o) => (
                    <tr key={o.id || o.orderNumber} className="hover:bg-neutral-50">
                      <td className="px-4 py-3 font-medium text-neutral-900">
                        {o.orderNumber}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-neutral-900">
                          {o.staffName}
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          {o.staffCode}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="max-w-[240px] space-y-0.5">
                          {o.items.slice(0, 3).map((i, idx) => (
                            <div key={idx} className="truncate text-xs text-neutral-700">
                              {i.qty}× {i.name}
                            </div>
                          ))}
                          {o.items.length > 3 && (
                            <div className="text-[11px] text-neutral-400">
                              +{o.items.length - 3} more
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-neutral-700">
                        {o.orderType}
                        {o.tableNumber ? ` · #${o.tableNumber}` : ""}
                      </td>
                      <td className="px-4 py-3 text-xs text-neutral-700">
                        {o.paymentMethod}
                      </td>
                      <td className="px-4 py-3 font-semibold text-neutral-900">
                        {formatPhp(o.total)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={o.status}
                          onChange={(e) =>
                            handleStatusChange(
                              o.id || o.orderNumber,
                              e.target.value as Order["status"]
                            )
                          }
                          className={
                            "rounded-md px-2 py-1 text-xs font-medium focus:outline-none " +
                            statusClass(o.status)
                          }
                        >
                          <option value="Pending">Pending</option>
                          <option value="Preparing">Preparing</option>
                          <option value="Ready">Ready</option>
                          <option value="Completed">Completed</option>
                          <option value="Voided">Voided</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs text-neutral-500">
                        {fmtDate(o.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-[11px] text-neutral-400">
          Showing {filtered.length} of {orders.length} orders
        </p>
          </>
        )}

        {/* Products Tab */}
        {activeTab === "products" && (
          <div>
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-neutral-900">
                Product listing
              </h3>
              <p className="text-[11px] text-neutral-500">
                Add and edit menu items, descriptions, photos, and pricing.
              </p>
            </div>
            <MenuManager />
          </div>
        )}

        {/* Staff Tab */}
        {activeTab === "staff" && (
          <div>
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-neutral-900">
                Staff listing
              </h3>
              <p className="text-[11px] text-neutral-500">
                Add staff details, manage access, and review each person's sales history.
              </p>
            </div>
            <StaffManager orders={orders} />
          </div>
        )}
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition sm:flex-initial " +
        (active
          ? "bg-neutral-900 text-white"
          : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900")
      }
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function statusClass(s: Order["status"]) {
  switch (s) {
    case "Pending":
      return "bg-amber-50 text-amber-700 border border-amber-200";
    case "Preparing":
      return "bg-blue-50 text-blue-700 border border-blue-200";
    case "Ready":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "Completed":
      return "bg-neutral-100 text-neutral-700 border border-neutral-200";
    case "Voided":
      return "bg-red-50 text-red-700 border border-red-200";
    default:
      return "bg-neutral-100 text-neutral-700 border border-neutral-200";
  }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4">
      <p className="text-[11px] uppercase tracking-wider text-neutral-500">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-neutral-900">
        {value}
      </p>
    </div>
  );
}
