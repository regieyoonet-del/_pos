import { useState } from "react";
import type { Staff } from "../types";
import { verifyStaffCode, isConfigured } from "../lib/airtable";

type Props = {
  onLogin: (staff: Staff) => void;
  onOpenSetup: () => void;
};

export default function StaffLogin({ onLogin, onOpenSetup }: Props) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const configured = isConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setError("");
    setLoading(true);
    try {
      const staff = await verifyStaffCode(code);
      if (!staff) {
        setError("Invalid staff code. Please try again.");
      } else {
        onLogin(staff);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to verify code.");
    } finally {
      setLoading(false);
    }
  };

  const appendDigit = (d: string) => {
    if (code.length >= 8) return;
    setCode((c) => c + d);
    setError("");
  };
  const backspace = () => setCode((c) => c.slice(0, -1));
  const clear = () => setCode("");

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-900 text-white">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 11l18-8v18l-18-8z" />
              <path d="M11 11v7" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
            Order Desk
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Enter your staff code to begin
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type="password"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="• • • •"
              className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-4 text-center text-2xl font-medium tracking-[0.4em] text-neutral-900 placeholder:text-neutral-300 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
              autoFocus
            />
            {code && (
              <button
                type="button"
                onClick={clear}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
                aria-label="Clear"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {error && (
            <p className="text-center text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!code || loading}
            className="w-full rounded-xl bg-neutral-900 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
          >
            {loading ? "Verifying..." : "Sign in"}
          </button>

          {/* Numeric keypad */}
          <div className="grid grid-cols-3 gap-2 pt-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => appendDigit(d)}
                className="rounded-xl border border-neutral-200 bg-white py-3 text-base font-medium text-neutral-900 transition hover:bg-neutral-50 active:bg-neutral-100"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={clear}
              className="rounded-xl border border-neutral-200 bg-white py-3 text-sm font-medium text-neutral-500 hover:bg-neutral-50"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => appendDigit("0")}
              className="rounded-xl border border-neutral-200 bg-white py-3 text-base font-medium text-neutral-900 hover:bg-neutral-50"
            >
              0
            </button>
            <button
              type="button"
              onClick={backspace}
              className="rounded-xl border border-neutral-200 bg-white py-3 text-sm font-medium text-neutral-500 hover:bg-neutral-50"
            >
              ←
            </button>
          </div>
        </form>

        <div className="mt-8 flex items-center justify-between text-[11px] text-neutral-400">
          <span>
            {configured ? (
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Airtable connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Demo mode
              </span>
            )}
          </span>
          <button
            onClick={onOpenSetup}
            className="hover:text-neutral-900"
          >
            Settings
          </button>
        </div>

        <p className="mt-6 text-center text-[11px] leading-relaxed text-neutral-400">
          {configured ? (
            <>
              Demo codes: <span className="font-medium">1001</span> (admin),{" "}
              <span className="font-medium">1002</span>,{" "}
              <span className="font-medium">1003</span>,{" "}
              <span className="font-medium">1004</span>
            </>
          ) : (
            <>
              Try <span className="font-medium">1001</span> (admin),{" "}
              <span className="font-medium">1002</span>,{" "}
              <span className="font-medium">1003</span>, or{" "}
              <span className="font-medium">1004</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
