import { useEffect, useState } from "react";
import { clearConfig, loadConfig, saveConfig } from "../lib/airtable";
import type { AirtableConfig } from "../types";

type Props = {
  open: boolean;
  onClose: () => void;
  onChange: () => void;
};

export default function SetupPanel({ open, onClose, onChange }: Props) {
  const [form, setForm] = useState<AirtableConfig>({
    token: "",
    baseId: "",
    menuTable: "Menu",
    staffTable: "Staff",
    ordersTable: "Orders",
    attendanceTable: "Attendance",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const existing = loadConfig();
    if (existing) setForm(existing);
  }, [open]);

  if (!open) return null;

  const handleSave = () => {
    saveConfig(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    onChange();
  };

  const handleClear = () => {
    clearConfig();
    setForm({
      token: "",
      baseId: "",
      menuTable: "Menu",
      staffTable: "Staff",
      ordersTable: "Orders",
      attendanceTable: "Attendance",
    });
    onChange();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-fade-up">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">
              Airtable Connection
            </h2>
            <p className="text-xs text-neutral-500">
              Plug in your Airtable details. Leave empty to use demo mode.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-3">
          <Field
            label="Personal Access Token"
            type="password"
            placeholder="pat..."
            value={form.token}
            onChange={(v) => setForm({ ...form, token: v })}
          />
          <Field
            label="Base ID"
            placeholder="appXXXXXXXXXXXXXX"
            value={form.baseId}
            onChange={(v) => setForm({ ...form, baseId: v })}
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Field
              label="Menu Table"
              value={form.menuTable}
              onChange={(v) => setForm({ ...form, menuTable: v })}
            />
            <Field
              label="Staff Table"
              value={form.staffTable}
              onChange={(v) => setForm({ ...form, staffTable: v })}
            />
            <Field
              label="Orders Table"
              value={form.ordersTable}
              onChange={(v) => setForm({ ...form, ordersTable: v })}
            />
            <Field
              label="Attendance Table"
              value={form.attendanceTable}
              onChange={(v) => setForm({ ...form, attendanceTable: v })}
            />
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-[11px] leading-relaxed text-neutral-600">
          <p className="font-medium text-neutral-800">Airtable schema guide</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>
              <b>Menu</b>: Name, Price, Category, Description, Image
              (attachment), Available (checkbox)
            </li>
            <li>
              <b>Staff</b>: Code (short text), Name, Role (Staff/Admin),
              Email, Phone, Position, Notes, Active (checkbox)
            </li>
            <li>
              <b>Orders</b>: Order Number, Staff Code, Staff Name, Items (long
              text), Subtotal, Total, Payment Method, Customer Name, Order Type,
              Table Number, Notes, Timestamp (datetime), Status (single select)
            </li>
            <li>
              <b>Attendance</b>: Staff Code, Staff Name, Date, Time In
              (datetime), Time Out (datetime)
            </li>
          </ul>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            onClick={handleClear}
            className="rounded-lg px-3 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
          >
            Use demo mode
          </button>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
            >
              {saved ? "Saved ✓" : "Save"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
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
        placeholder={placeholder}
        className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
      />
    </label>
  );
}
