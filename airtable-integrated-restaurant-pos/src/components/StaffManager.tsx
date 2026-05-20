import { useEffect, useMemo, useState } from "react";
import { fetchStaff, saveStaff } from "../lib/airtable";
import type { Order, Staff, StaffDraft } from "../types";
import { formatPhp } from "../utils/money";
import DailySalesSummary from "./DailySalesSummary";
import AttendanceView from "./AttendanceView";

type Props = {
  orders: Order[];
};

export default function StaffManager({ orders }: Props) {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<StaffDraft | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchStaff();
      setStaffList(data);
      setSelectedStaffId((current) => current || data[0]?.id || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load staff.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredStaff = useMemo(() => {
    const q = query.trim().toLowerCase();
    return staffList.filter((s) => {
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        (s.position || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q) ||
        (s.phone || "").toLowerCase().includes(q)
      );
    });
  }, [staffList, query]);

  const selectedStaff =
    staffList.find((s) => s.id === selectedStaffId) || filteredStaff[0] || null;

  const selectedOrders = useMemo(() => {
    if (!selectedStaff) return [];
    return orders.filter(
      (o) =>
        o.staffCode.toLowerCase() === selectedStaff.code.toLowerCase() ||
        o.staffName.toLowerCase() === selectedStaff.name.toLowerCase()
    );
  }, [orders, selectedStaff]);

  const staffStats = useMemo(() => {
    const map = new Map<string, { orders: number; sales: number; lastOrder: string }>();
    staffList.forEach((s) => map.set(s.id, { orders: 0, sales: 0, lastOrder: "" }));
    orders.forEach((order) => {
      const staff = staffList.find(
        (s) =>
          s.code.toLowerCase() === order.staffCode.toLowerCase() ||
          s.name.toLowerCase() === order.staffName.toLowerCase()
      );
      if (!staff) return;
      const current = map.get(staff.id) || { orders: 0, sales: 0, lastOrder: "" };
      current.orders += 1;
      current.sales += order.total;
      if (!current.lastOrder || order.timestamp > current.lastOrder) {
        current.lastOrder = order.timestamp;
      }
      map.set(staff.id, current);
    });
    return map;
  }, [orders, staffList]);

  const selectedStats = selectedStaff
    ? staffStats.get(selectedStaff.id) || { orders: 0, sales: 0, lastOrder: "" }
    : { orders: 0, sales: 0, lastOrder: "" };

  const startCreate = () => {
    setDraft({
      code: "",
      name: "",
      role: "staff",
      email: "",
      phone: "",
      position: "",
      notes: "",
      active: true,
    });
    setEditorOpen(true);
  };

  const startEdit = (staff: Staff) => {
    setDraft({
      id: staff.id,
      code: staff.code,
      name: staff.name,
      role: staff.role,
      email: staff.email || "",
      phone: staff.phone || "",
      position: staff.position || "",
      notes: staff.notes || "",
      active: staff.active !== false,
    });
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setDraft(null);
  };

  const handleSave = async () => {
    if (!draft) return;
    if (!draft.name.trim() || !draft.code.trim()) {
      alert("Please complete the staff name and code.");
      return;
    }
    setSaving(true);
    try {
      const id = await saveStaff(draft);
      await load();
      setSelectedStaffId(id);
      closeEditor();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save staff.");
    } finally {
      setSaving(false);
    }
  };

  const fmtDate = (iso: string) => {
    if (!iso) return "No orders yet";
    try {
      return new Date(iso).toLocaleString("en-PH", {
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
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 min-w-[220px]">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search staff..."
            className="w-full rounded-lg border border-neutral-200 bg-white py-2 pl-8 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Refresh
          </button>
          <button
            onClick={startCreate}
            className="rounded-lg bg-neutral-900 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-800"
          >
            Add staff
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
          {loading ? (
            <div className="p-10 text-center text-sm text-neutral-400">
              Loading staff...
            </div>
          ) : error ? (
            <div className="p-6 text-sm text-red-700">
              {error}{" "}
              <button onClick={load} className="underline">
                Retry
              </button>
            </div>
          ) : filteredStaff.length === 0 ? (
            <div className="p-10 text-center text-sm text-neutral-400">
              No staff found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Staff</th>
                    <th className="px-4 py-3 font-medium">Contact</th>
                    <th className="px-4 py-3 font-medium">Sales</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredStaff.map((s) => {
                    const stats = staffStats.get(s.id) || {
                      orders: 0,
                      sales: 0,
                      lastOrder: "",
                    };
                    return (
                      <tr
                        key={s.id}
                        className={
                          "cursor-pointer hover:bg-neutral-50 " +
                          (selectedStaff?.id === s.id ? "bg-neutral-50" : "")
                        }
                        onClick={() => setSelectedStaffId(s.id)}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-900 text-xs font-semibold uppercase text-white">
                              {initials(s.name)}
                            </div>
                            <div>
                              <p className="font-medium text-neutral-900">
                                {s.name}
                              </p>
                              <p className="text-[11px] text-neutral-500">
                                Code {s.code} · {s.role === "admin" ? "Admin" : "Staff"}
                              </p>
                              {s.position && (
                                <p className="text-[11px] text-neutral-400">
                                  {s.position}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-600">
                          <div>{s.email || "No email"}</div>
                          <div>{s.phone || "No phone"}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-neutral-900">
                            {formatPhp(stats.sales)}
                          </div>
                          <div className="text-[11px] text-neutral-500">
                            {stats.orders} orders
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={
                              "rounded-full px-2 py-1 text-[10px] font-medium " +
                              (s.active === false
                                ? "bg-red-50 text-red-700"
                                : "bg-emerald-50 text-emerald-700")
                            }
                          >
                            {s.active === false ? "Inactive" : "Active"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              startEdit(s);
                            }}
                            className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {selectedStaff ? (
            <>
              <div className="rounded-xl border border-neutral-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-neutral-900">
                      {selectedStaff.name}
                    </h3>
                    <p className="text-[11px] text-neutral-500">
                      {selectedStaff.position || "No position set"}
                    </p>
                  </div>
                  <button
                    onClick={() => startEdit(selectedStaff)}
                    className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Edit info
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <MiniStat label="Total sales" value={formatPhp(selectedStats.sales)} />
                  <MiniStat label="Orders" value={String(selectedStats.orders)} />
                  <MiniStat
                    label="Avg. ticket"
                    value={
                      selectedStats.orders === 0
                        ? formatPhp(0)
                        : formatPhp(selectedStats.sales / selectedStats.orders)
                    }
                  />
                  <MiniStat label="Last order" value={fmtDate(selectedStats.lastOrder)} />
                </div>
                {(selectedStaff.email || selectedStaff.phone || selectedStaff.notes) && (
                  <div className="mt-4 border-t border-neutral-100 pt-3 text-xs text-neutral-600">
                    {selectedStaff.email && <p>Email: {selectedStaff.email}</p>}
                    {selectedStaff.phone && <p>Phone: {selectedStaff.phone}</p>}
                    {selectedStaff.notes && (
                      <p className="mt-2 text-neutral-500">{selectedStaff.notes}</p>
                    )}
                  </div>
                )}
              </div>
              <DailySalesSummary orders={selectedOrders} />
              <AttendanceView
                staffCode={selectedStaff.code}
                label={`${selectedStaff.name}'s Attendance`}
              />
            </>
          ) : (
            <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-400">
              Select a staff member to view sales history.
            </div>
          )}
        </div>
      </div>

      {editorOpen && draft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl animate-fade-up">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-neutral-900">
                  {draft.id ? "Edit staff" : "Add staff"}
                </h3>
                <p className="text-xs text-neutral-500">
                  Set staff code, contact info, role, and access status.
                </p>
              </div>
              <button
                onClick={closeEditor}
                className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
                aria-label="Close editor"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field
                label="Staff name"
                value={draft.name}
                onChange={(value) => setDraft({ ...draft, name: value })}
              />
              <Field
                label="Staff code"
                value={draft.code}
                onChange={(value) => setDraft({ ...draft, code: value })}
              />
              <Field
                label="Position"
                value={draft.position || ""}
                onChange={(value) => setDraft({ ...draft, position: value })}
              />
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-neutral-600">
                  Role
                </span>
                <select
                  value={draft.role}
                  onChange={(e) =>
                    setDraft({ ...draft, role: e.target.value as StaffDraft["role"] })
                  }
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <Field
                label="Email"
                value={draft.email || ""}
                onChange={(value) => setDraft({ ...draft, email: value })}
              />
              <Field
                label="Phone"
                value={draft.phone || ""}
                onChange={(value) => setDraft({ ...draft, phone: value })}
              />
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[11px] font-medium text-neutral-600">
                  Access status
                </span>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, active: !draft.active })}
                  className={
                    "w-full rounded-lg border px-3 py-2 text-left text-sm transition " +
                    (draft.active
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-neutral-200 bg-white text-neutral-600")
                  }
                >
                  {draft.active ? "Active - can sign in" : "Inactive - sign in blocked"}
                </button>
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[11px] font-medium text-neutral-600">
                  Notes
                </span>
                <textarea
                  value={draft.notes || ""}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  rows={3}
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </label>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={closeEditor}
                className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
              >
                {saving ? "Saving..." : "Save staff"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-neutral-50 p-3">
      <p className="text-[10px] uppercase tracking-wider text-neutral-500">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-neutral-900">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium text-neutral-600">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
      />
    </label>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("") || "ST";
}
