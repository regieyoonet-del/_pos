import { useEffect, useState } from "react";
import type { AttendanceRecord, Staff } from "../types";
import { fetchOpenAttendance, clockIn, clockOut } from "../lib/airtable";

type Props = {
  staff: Staff;
};

export default function ClockStatus({ staff }: Props) {
  const [openRecord, setOpenRecord] = useState<AttendanceRecord | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const record = await fetchOpenAttendance(staff.code);
      setOpenRecord(record);
    } catch {
      // silently fail — clock status is secondary
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staff.code]);

  const handleClockIn = async () => {
    setLoading(true);
    try {
      await clockIn(staff.code, staff.name);
      await load();
    } catch {
      alert("Failed to clock in.");
    } finally {
      setLoading(false);
    }
  };

  const handleClockOut = async () => {
    if (!openRecord) return;
    setLoading(true);
    try {
      await clockOut(openRecord.id);
      await load();
    } catch {
      alert("Failed to clock out.");
    } finally {
      setLoading(false);
    }
  };

  const clockedIn = !!openRecord;

  const elapsed = openRecord
    ? getElapsed(openRecord.timeIn)
    : null;

  return (
    <div className="flex items-center gap-2">
      {clockedIn && elapsed && (
        <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700 sm:inline-flex sm:items-center sm:gap-1">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
          {elapsed}
        </span>
      )}
      <button
        onClick={clockedIn ? handleClockOut : handleClockIn}
        disabled={loading}
        className={
          "rounded-lg px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 " +
          (clockedIn
            ? "bg-red-50 text-red-700 hover:bg-red-100"
            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100")
        }
      >
        {loading ? "..." : clockedIn ? "Clock out" : "Clock in"}
      </button>
    </div>
  );
}

function getElapsed(timeInIso: string): string {
  const diff = Date.now() - new Date(timeInIso).getTime();
  if (diff < 0) return "0m";
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}
