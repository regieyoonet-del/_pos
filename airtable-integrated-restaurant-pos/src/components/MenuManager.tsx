import { useEffect, useMemo, useState } from "react";
import { fetchMenu, saveMenuItem } from "../lib/airtable";
import type { MenuItem, MenuItemDraft } from "../types";
import { formatPhp } from "../utils/money";

export default function MenuManager() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<MenuItemDraft | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchMenu();
      setMenu(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load menu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [menu, query]);

  const startCreate = () => {
    setSelected({
      name: "",
      price: 0,
      category: "",
      description: "",
      imageUrl: "",
      emoji: "",
      available: true,
    });
    setEditorOpen(true);
  };

  const startEdit = (item: MenuItem) => {
    setSelected({
      id: item.id,
      name: item.name,
      price: item.price,
      category: item.category,
      description: item.description || "",
      imageUrl: item.image || "",
      emoji: item.emoji || "",
      available: item.available,
    });
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setSelected(null);
  };

  const handleSave = async () => {
    if (!selected) return;
    if (!selected.name.trim() || !selected.category.trim()) {
      alert("Please complete the product name and category.");
      return;
    }
    setSaving(true);
    try {
      await saveMenuItem(selected);
      await load();
      closeEditor();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setSaving(false);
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
            placeholder="Search products..."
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
            Add product
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        {loading ? (
          <div className="p-10 text-center text-sm text-neutral-400">
            Loading products...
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
            No products found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Available</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100 text-lg">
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
                        <div>
                          <p className="font-medium text-neutral-900">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-neutral-500">
                            {item.description || "No description"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-700">
                      {item.category}
                    </td>
                    <td className="px-4 py-3 font-semibold text-neutral-900">
                      {formatPhp(item.price)}
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-700">
                      {item.available ? "Yes" : "No"}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => startEdit(item)}
                        className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editorOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl animate-fade-up">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-neutral-900">
                  {selected.id ? "Edit product" : "Add product"}
                </h3>
                <p className="text-xs text-neutral-500">
                  Update product name, pricing, availability, and display info.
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
                label="Product name"
                value={selected.name}
                onChange={(value) => setSelected({ ...selected, name: value })}
              />
              <Field
                label="Category"
                value={selected.category}
                onChange={(value) => setSelected({ ...selected, category: value })}
              />
              <Field
                label="Price"
                type="number"
                step="0.01"
                value={String(selected.price)}
                onChange={(value) =>
                  setSelected({ ...selected, price: Number(value) || 0 })
                }
              />
              <Field
                label="Emoji"
                value={selected.emoji || ""}
                onChange={(value) => setSelected({ ...selected, emoji: value })}
              />
              <Field
                label="Image URL"
                value={selected.imageUrl || ""}
                onChange={(value) => setSelected({ ...selected, imageUrl: value })}
              />
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-neutral-600">
                  Available
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelected({ ...selected, available: !selected.available })
                  }
                  className={
                    "w-full rounded-lg border px-3 py-2 text-left text-sm transition " +
                    (selected.available
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-neutral-200 bg-white text-neutral-600")
                  }
                >
                  {selected.available ? "Available for ordering" : "Hidden from ordering"}
                </button>
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[11px] font-medium text-neutral-600">
                  Description
                </span>
                <textarea
                  value={selected.description || ""}
                  onChange={(e) =>
                    setSelected({ ...selected, description: e.target.value })
                  }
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
                {saving ? "Saving..." : "Save product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  step,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium text-neutral-600">
        {label}
      </span>
      <input
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
      />
    </label>
  );
}
