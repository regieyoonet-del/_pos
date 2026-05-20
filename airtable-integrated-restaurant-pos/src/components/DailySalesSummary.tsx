import { useMemo, useState } from "react";
import type { Order } from "../types";
import { formatPhp } from "../utils/money";

type Props = {
  orders: Order[];
};

type DailySales = {
  date: string;
  orderCount: number;
  totalRevenue: number;
  staffList: string[];
};

export default function DailySalesSummary({ orders }: Props) {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const today = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    return orders.filter((o) => o.timestamp.startsWith(todayStr));
  }, [orders]);

  const todayStats = useMemo(() => {
    const totalRevenue = today.reduce((sum, o) => sum + o.total, 0);
    const orderCount = today.length;
    const avgOrder = orderCount > 0 ? totalRevenue / orderCount : 0;
    const staffSet = new Set(today.map((o) => o.staffName));
    return {
      totalRevenue,
      orderCount,
      avgOrder,
      staffCount: staffSet.size,
    };
  }, [today]);

  const dailySales = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number);
    const filtered = orders.filter((o) => {
      const d = new Date(o.timestamp);
      return d.getFullYear() === year && d.getMonth() + 1 === month;
    });

    const grouped = new Map<string, DailySales>();

    filtered.forEach((order) => {
      const date = order.timestamp.split("T")[0];
      if (!grouped.has(date)) {
        grouped.set(date, {
          date,
          orderCount: 0,
          totalRevenue: 0,
          staffList: [],
        });
      }
      const day = grouped.get(date)!;
      day.orderCount += 1;
      day.totalRevenue += order.total;
      if (!day.staffList.includes(order.staffName)) {
        day.staffList.push(order.staffName);
      }
    });

    return Array.from(grouped.values()).sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [orders, selectedMonth]);

  const monthOptions = useMemo(() => {
    const months = new Set<string>();
    orders.forEach((o) => {
      const d = new Date(o.timestamp);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      months.add(key);
    });
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    months.add(currentMonth);
    return Array.from(months).sort().reverse();
  }, [orders]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-PH", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const monthTotal = dailySales.reduce((sum, d) => sum + d.totalRevenue, 0);
  const monthOrders = dailySales.reduce((sum, d) => sum + d.orderCount, 0);

  return (
    <div className="space-y-4">
      {/* Today's Summary */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-neutral-900">
          Today's Sales
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500">
              Revenue
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-neutral-900">
              {formatPhp(todayStats.totalRevenue)}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500">
              Orders
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-neutral-900">
              {todayStats.orderCount}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500">
              Avg Order
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-neutral-900">
              {formatPhp(todayStats.avgOrder)}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500">
              Staff Active
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-neutral-900">
              {todayStats.staffCount}
            </p>
          </div>
        </div>
      </div>

      {/* Monthly Sales */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900">
              Daily Sales Report
            </h3>
            <p className="text-[11px] text-neutral-500">
              View sales breakdown by day
            </p>
          </div>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
          >
            {monthOptions.map((month) => {
              const [year, m] = month.split("-");
              const date = new Date(Number(year), Number(m) - 1);
              const label = date.toLocaleDateString("en-PH", {
                month: "long",
                year: "numeric",
              });
              return (
                <option key={month} value={month}>
                  {label}
                </option>
              );
            })}
          </select>
        </div>

        {dailySales.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-400">
            No sales data for this month
          </div>
        ) : (
          <>
            <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                  Month Total
                </p>
                <p className="mt-1 text-lg font-semibold text-neutral-900">
                  {formatPhp(monthTotal)}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                  Total Orders
                </p>
                <p className="mt-1 text-lg font-semibold text-neutral-900">
                  {monthOrders}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                  Days Active
                </p>
                <p className="mt-1 text-lg font-semibold text-neutral-900">
                  {dailySales.length}
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Orders</th>
                      <th className="px-4 py-3 font-medium">Revenue</th>
                      <th className="px-4 py-3 font-medium">Staff</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {dailySales.map((day) => (
                      <tr key={day.date} className="hover:bg-neutral-50">
                        <td className="px-4 py-3">
                          <p className="font-medium text-neutral-900">
                            {formatDate(day.date)}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-sm text-neutral-700">
                          {day.orderCount}
                        </td>
                        <td className="px-4 py-3 font-semibold text-neutral-900">
                          {formatPhp(day.totalRevenue)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {day.staffList.slice(0, 3).map((staff) => (
                              <span
                                key={staff}
                                className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-700"
                              >
                                {staff}
                              </span>
                            ))}
                            {day.staffList.length > 3 && (
                              <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-500">
                                +{day.staffList.length - 3}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
