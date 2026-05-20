import { useEffect, useMemo, useState } from "react";
import type { Order, Staff } from "../types";
import { fetchOrders, updateOrderStatus } from "../lib/airtable";
import { formatPhp } from "../utils/money";
import DailySalesSummary from "./DailySalesSummary";
import AttendanceView from "./AttendanceView";

type Tab = "sales" | "orders" | "attendance";

type Props = {
  staff: Staff;
  onBack: () => void;
  onLogout: () => void;
};

export default function StaffDashboard({ staff, onBack, onLogout }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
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

  // Scope everything to this staff member
  const myOrders = useMemo(
    () =>
      orders.filter((o) =>
        o.staffCode.toLowerCase() === staff.code.toLowerCase() ||
        o.staffName.toLowerCase() === staff.name.toLowerCase()
      ),
    [orders, staff.code, staff.name]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myOrders.filter((o) => {
      if (filterStatus !== "All" && o.status !== filterStatus) return false;
      if (
        q &&
        !o.orderNumber.toLowerCase().includes(q) &&
        !o.items.some((i) => i.name.toLowerCase().includes(q))
      )
        return false;
      return true;
    });
  }, [myOrders, filterStatus, search]);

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
            aria-label="Back to POS"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5" />
              <path d="M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <p className="text-sm font-semibold text-neutral-900">
              My Dashboard
            </p>
            <p className="text-[11px] text-neutral-500">
              {staff.name} · Code {staff.code}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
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
            label="My Sales"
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
            label="My Orders"
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11H3v10h6V11z" />
                <path d="M15 3h6v18h-6V3z" />
                <path d="M3 3h18" />
              </svg>
            }
          />
          <TabButton
            active={activeTab === "attendance"}
            onClick={() => setActiveTab("attendance")}
            label="Attendance"
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
            }
          />
        </div>

        {/* My Sales */}
        {activeTab === "sales" && <DailySalesSummary orders={myOrders} />}

        {/* My Orders */}
        {activeTab === "orders" && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat label="My orders" value={totalOrders.toString()} />
              <Stat label="My total sales" value={formatPhp(totalSales)} />
              <Stat
                label="Avg. ticket"
                value={
                  totalOrders === 0
                    ? formatPhp(0)
                    : formatPhp(totalSales / totalOrders)
                }
              />
            </div>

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
                  placeholder="Search my orders or items..."
                  className="w-full rounded-lg border border-neutral-200 bg-white py-2 pl-8 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>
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
                  You haven't taken any orders yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wider text-neutral-500">
                      <tr>
                        <th className="px-4 py-3 font-medium">Order</th>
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
              Showing {filtered.length} of {myOrders.length} orders
            </p>
          </>
        )}

        {/* My Attendance */}
        {activeTab === "attendance" && (
          <AttendanceView
            staffCode={staff.code}
            label="My Attendance"
          />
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
