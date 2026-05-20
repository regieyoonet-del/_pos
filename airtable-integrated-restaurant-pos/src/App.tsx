import { useEffect, useState } from "react";
import type { Staff } from "./types";
import { loadSession, saveSession, clearSession } from "./lib/session";
import StaffLogin from "./components/StaffLogin";
import POS from "./components/POS";
import Admin from "./components/Admin";
import StaffDashboard from "./components/StaffDashboard";
import SetupPanel from "./components/SetupPanel";

type View = "login" | "pos" | "dashboard";

export default function App() {
  const [view, setView] = useState<View>("login");
  const [staff, setStaff] = useState<Staff | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);

  // Restore session on mount so staff aren't asked to log in on every refresh
  useEffect(() => {
    const saved = loadSession();
    if (saved) {
      setStaff(saved);
      setView("pos");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If someone tries to visit pos/dashboard without login, bounce to login.
  useEffect(() => {
    if (!staff && view !== "login") setView("login");
  }, [staff, view]);

  const handleLogin = (s: Staff) => {
    saveSession(s);
    setStaff(s);
    setView("pos");
  };

  const handleLogout = () => {
    clearSession();
    setStaff(null);
    setView("login");
  };

  return (
    <div className="min-h-screen bg-neutral-50 font-sans text-neutral-900">
      {view === "login" && (
        <StaffLogin
          onLogin={handleLogin}
          onOpenSetup={() => setSetupOpen(true)}
        />
      )}
      {view === "pos" && staff && (
        <POS
          staff={staff}
          onLogout={handleLogout}
          onOpenDashboard={() => setView("dashboard")}
          onOpenSetup={() => setSetupOpen(true)}
        />
      )}
      {view === "dashboard" && staff && (
        staff.role === "admin" ? (
          <Admin
            staff={staff}
            onBack={() => setView("pos")}
            onOpenSetup={() => setSetupOpen(true)}
            onLogout={handleLogout}
          />
        ) : (
          <StaffDashboard
            staff={staff}
            onBack={() => setView("pos")}
            onLogout={handleLogout}
          />
        )
      )}
      <SetupPanel
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        onChange={() => {
          // Force reload so menu/staff refresh if needed
          window.location.reload();
        }}
      />
    </div>
  );
}
