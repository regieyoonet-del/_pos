import { useEffect, useMemo, useState } from "react";
import type { AttendanceRecord } from "../types";
import { fetchAttendance } from "../lib/airtable";

type Props = {
  staffCode?: string; // if passed, filter to this staff member only
  label?: string;
};

export default function AttendanceView({ staffCode, label }: Props) {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAttendance();
      setRecords(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load attendance."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const monthOptions = useMemo(() => {
    const months = new Set<string>();
    records.forEach((r) => {
      if (r.date) {
        const d = new Date(r.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        months.add(key);
      }
    });
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    months.add(currentMonth);
    return Array.from(months).sort().reverse();
  }, [records]);

  const filtered = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number);
    return records.filter((r) => {
      if (!r.date) return false;
      const d = new Date(r.date);
      if (d.getFullYear() !== year || d.getMonth() + 1 !== month) return false;
      if (staffCode && r.staffCode.toLowerCase() !== staffCode.toLowerCase())
        return false;
      return true;
    });
  }, [records, selectedMonth, staffCode]);

  const stats = useMemo(() => {
    const completed = filtered.filter((r) => r.timeOut);
    const totalMinutes = completed.reduce(
      (sum, r) => sum + (r.duration || 0),
      0
    );
    const totalHours = totalMinutes / 60;
    const daysPresent = completed.length;
    const avgHours = daysPresent > 0 ? totalHours / daysPresent : 0;
    return {
      daysPresent,
      totalHours,
      avgHours,
    };
  }, [filtered]);

  const fmtTime = (iso: string | undefined) => {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleTimeString("en-PH", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };

  const fmtDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-PH", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const fmtDuration = (minutes: number | undefined) => {
    if (minutes == null) return "—";
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900">
            {label || "Attendance Log"}
          </h3>
          <p className="text-[11px] text-neutral-500">
            Clock-in and clock-out records
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Refresh
          </button>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
          >
            {monthOptions.map((month) => {
              const [year, m] = month.split("-");
              const date = new Date(Number(year), Number(m) - 1);
              const mlabel = date.toLocaleDateString("en-PH", {
                month: "long",
                year: "numeric",
              });
              return (
                <option key={month} value={month}>
                  {mlabel}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Days present" value={String(stats.daysPresent)} />
        <Stat label="Total hours" value={`${stats.totalHours.toFixed(1)}h`} />
        <Stat label="Avg / day" value={`${stats.avgHours.toFixed(1)}h`} />
      </div>

      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        {loading ? (
          <div className="p-10 text-center text-sm text-neutral-400">
            Loading attendance...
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
            No attendance records for this period.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  {!staffCode && (
                    <th className="px-4 py-3 font-medium">Staff</th>
                  )}
                  <th className="px-4 py-3 font-medium">Time in</th>
                  <th className="px-4 py-3 font-medium">Time out</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((r) => {
                  const open = !r.timeOut;
                  return (
                    <tr key={r.id} className="hover:bg-neutral-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-neutral-900">
                          {fmtDate(r.date)}
                        </p>
                      </td>
                      {!staffCode && (
                        <td className="px-4 py-3">
                          <p className="text-neutral-900">{r.staffName}</p>
                          <p className="text-[11px] text-neutral-500">
                            {r.staffCode}
                          </p>
                        </td>
                      )}
                      <td className="px-4 py-3 text-neutral-900">
                        {fmtTime(r.timeIn)}
                      </td>
                      <td className="px-4 py-3 text-neutral-900">
                        {open ? (
                          <span className="text-emerald-600">On shift</span>
                        ) : (
                          fmtTime(r.timeOut)
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-neutral-900">
                        {open ? "—" : fmtDuration(r.duration)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            "rounded-full px-2 py-1 text-[10px] font-medium " +
                            (open
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-neutral-100 text-neutral-600")
                          }
                        >
                          {open ? "On shift" : "Completed"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3">
      <p className="text-[10px] uppercase tracking-wider text-neutral-500">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold tracking-tight text-neutral-900">
        {value}
      </p>
    </div>
  );
}
