import React, { useState, useEffect } from "react";
import { Sparkles, Calendar, ClipboardList, ShieldAlert, BookOpen, User, RefreshCw, Bell, Layers, Power, Info } from "lucide-react";
import { Employee, LeaveRequest, Holiday, Notification, LeaveType } from "./types";
import EmployeeDashboard from "./components/EmployeeDashboard";
import ManagerDashboard from "./components/ManagerDashboard";
import TeamCalendar from "./components/TeamCalendar";
import AIChatPanel from "./components/AIChatPanel";

export default function App() {
  // State
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  // Current active user simulation
  const [currentUserId, setCurrentUserId] = useState<string>("emp-3"); // Charlie Green (Employee) by default
  const [currentUser, setCurrentUser] = useState<Employee | null>(null);
  
  // Tabs and navigation
  const [activeTab, setActiveTab] = useState<"dashboard" | "chat" | "calendar" | "policy">("dashboard");
  const [loading, setLoading] = useState(true);
  
  // Autofill draft passed from Chatbot
  const [autofillDraft, setAutofillDraft] = useState<{ leaveType: LeaveType; startDate: string; endDate: string; reason: string } | null>(null);

  // Fetch initial data
  const fetchData = async () => {
    setLoading(true);
    try {
      // Parallel fetches for speed and safety
      const [empRes, leaveRes, holidayRes] = await Promise.all([
        fetch("/api/employees"),
        fetch("/api/leaves"),
        fetch("/api/holidays")
      ]);

      const [empData, leaveData, holidayData] = await Promise.all([
        empRes.json(),
        leaveRes.json(),
        holidayRes.json()
      ]);

      setEmployees(empData);
      setLeaveRequests(leaveData);
      setHolidays(holidayData);

      // Find current user profile
      const userProfile = empData.find((e: any) => e.id === currentUserId);
      if (userProfile) {
        setCurrentUser(userProfile);
        // Fetch notifications for active user
        const notsRes = await fetch(`/api/notifications?employeeId=${currentUserId}`);
        const notsData = await notsRes.json();
        setNotifications(notsData);
      }
    } catch (err) {
      console.error("Error loading application state:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentUserId]);

  // Actions
  const handleAddLeave = async (leaveData: { leaveType: LeaveType; startDate: string; endDate: string; reason: string }) => {
    const res = await fetch("/api/leaves", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: currentUserId,
        ...leaveData
      })
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || "Failed to submit leave request.");
    }

    // Refresh state
    await fetchData();
  };

  const handleApproveLeave = async (id: string, comments: string) => {
    const res = await fetch(`/api/leaves/${id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ comments })
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || "Failed to approve request.");
    }

    await fetchData();
  };

  const handleRejectLeave = async (id: string, comments: string) => {
    const res = await fetch(`/api/leaves/${id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ comments })
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || "Failed to reject request.");
    }

    await fetchData();
  };

  const handleMarkNotificationRead = async (id: string) => {
    const res = await fetch(`/api/notifications/${id}/read`, {
      method: "POST"
    });
    if (res.ok) {
      // Local state optimization
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    }
  };

  const handleAutofillLeave = (draft: { leaveType: LeaveType; startDate: string; endDate: string; reason: string }) => {
    setAutofillDraft(draft);
    setActiveTab("dashboard");
  };

  const getUnreadNotificationCount = () => {
    return notifications.filter(n => !n.read).length;
  };

  if (loading && !currentUser) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center text-zinc-400 gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-400" />
        <span className="text-sm font-semibold tracking-wide uppercase">Booting SmartLeave AI...</span>
      </div>
    );
  }

  return (
    <div id="smartleave-app-root" className="min-h-screen bg-[#050505] text-[#E0E0E0] flex flex-col font-sans antialiased">
      {/* Simulation Persona Header Bar */}
      <div className="bg-[#0a0a0a] border-b border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 select-none">
        <div className="flex items-center gap-2">
          <Layers className="text-blue-400 w-4 h-4" />
          <span className="font-semibold text-zinc-300">Sandbox Switcher:</span>
          <span className="text-[10px] text-zinc-500 bg-black/40 px-2 py-0.5 rounded border border-white/5">
            Click to hot-swap system roles & permissions
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto py-0.5">
          {/* Charlie - Employee */}
          <button
            onClick={() => {
              setCurrentUserId("emp-3");
              setAutofillDraft(null);
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border transition font-medium whitespace-nowrap ${
              currentUserId === "emp-3"
                ? "bg-blue-600/15 border-blue-500/30 text-blue-400 font-semibold"
                : "bg-white/5 border-white/5 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            Charlie (Employee - DevOps)
          </button>

          {/* David - Employee */}
          <button
            onClick={() => {
              setCurrentUserId("emp-4");
              setAutofillDraft(null);
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border transition font-medium whitespace-nowrap ${
              currentUserId === "emp-4"
                ? "bg-blue-600/15 border-blue-500/30 text-blue-400 font-semibold"
                : "bg-white/5 border-white/5 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            David (Employee - Frontend)
          </button>

          {/* Bob - Manager */}
          <button
            onClick={() => {
              setCurrentUserId("emp-2");
              setAutofillDraft(null);
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border transition font-medium whitespace-nowrap ${
              currentUserId === "emp-2"
                ? "bg-blue-600/15 border-blue-500/30 text-blue-400 font-semibold"
                : "bg-white/5 border-white/5 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            Bob (DevOps Manager)
          </button>

          {/* Alice - HR Admin */}
          <button
            onClick={() => {
              setCurrentUserId("emp-1");
              setAutofillDraft(null);
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border transition font-medium whitespace-nowrap ${
              currentUserId === "emp-1"
                ? "bg-blue-600/15 border-blue-500/30 text-blue-400 font-semibold"
                : "bg-white/5 border-white/5 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            Alice (HR Director / Admin)
          </button>
        </div>
      </div>

      {/* Main Header */}
      <header className="bg-[#050505] border-b border-white/10 px-10 py-5 flex flex-col sm:flex-row justify-between sm:items-center gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(37,99,235,0.4)] text-white">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white flex items-center gap-2">
              SmartLeave AI
              <span className="text-[10px] font-mono bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded border border-blue-500/30">ENTERPRISE V4.1</span>
            </h1>
            <p className="text-xs text-zinc-500">Azure AI-Enabled Environment</p>
          </div>
        </div>

        {/* User Card */}
        {currentUser && (
          <div className="flex items-center gap-3 bg-zinc-900/40 border border-white/5 px-4 py-2 rounded-xl self-end sm:self-auto max-w-[280px] shadow-xl">
            <img src={currentUser.avatar} alt={currentUser.name} className="w-8 h-8 rounded-full object-cover border border-white/10" />
            <div className="text-left">
              <span className="text-xs font-semibold text-white block truncate leading-none mb-1">{currentUser.name}</span>
              <span className="text-[10px] font-mono uppercase bg-white/5 text-zinc-400 border border-white/10 px-1.5 py-0.5 rounded font-bold">
                {currentUser.role} • {currentUser.department}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* Sub Header Navigation */}
      <div className="bg-[#0a0a0a] border-b border-white/10 px-10 flex justify-between items-center shrink-0">
        <nav className="flex gap-1 overflow-x-auto py-1">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-4 py-3 text-xs font-medium border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "dashboard"
                ? "border-blue-500 text-blue-400 font-semibold"
                : "border-transparent text-zinc-500 hover:text-zinc-200"
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            {currentUser?.role === "Employee" ? "My Leave Dashboard" : "Manager Approval Board"}
          </button>

          <button
            onClick={() => setActiveTab("chat")}
            className={`px-4 py-3 text-xs font-medium border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "chat"
                ? "border-blue-500 text-blue-400 font-semibold"
                : "border-transparent text-zinc-500 hover:text-zinc-200"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            AI HR Assistant
          </button>

          <button
            onClick={() => setActiveTab("calendar")}
            className={`px-4 py-3 text-xs font-medium border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "calendar"
                ? "border-blue-500 text-blue-400 font-semibold"
                : "border-transparent text-zinc-500 hover:text-zinc-200"
            }`}
          >
            <Calendar className="w-4 h-4" />
            Team Calendar
          </button>

          <button
            onClick={() => setActiveTab("policy")}
            className={`px-4 py-3 text-xs font-medium border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "policy"
                ? "border-blue-500 text-blue-400 font-semibold"
                : "border-transparent text-zinc-500 hover:text-zinc-200"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            HR Leave Policies
          </button>
        </nav>

        {/* Sync Button */}
        <button
          onClick={fetchData}
          className="text-zinc-500 hover:text-zinc-300 p-2 rounded transition flex items-center gap-1.5 text-xs font-medium"
          title="Refresh real-time databases"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sync</span>
        </button>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-8 max-w-7xl w-full mx-auto space-y-6">
        
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-zinc-500 gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-400" />
            <span>Synchronizing live records...</span>
          </div>
        ) : !currentUser ? (
          <div className="bg-rose-950/20 border border-rose-500/20 text-rose-300 p-4 rounded-xl text-center text-sm">
            Failed to load active employee session. Please select a user from the Switcher bar at the top of the screen.
          </div>
        ) : (
          <div className="transition-all duration-200">
            {/* Dashboard Tab Router */}
            {activeTab === "dashboard" && (
              currentUser.role === "Employee" ? (
                <EmployeeDashboard
                  currentUser={currentUser}
                  leaveRequests={leaveRequests}
                  holidays={holidays}
                  notifications={notifications}
                  onAddLeave={handleAddLeave}
                  onMarkNotificationRead={handleMarkNotificationRead}
                  autofillDraft={autofillDraft}
                  clearAutofillDraft={() => setAutofillDraft(null)}
                />
              ) : (
                <ManagerDashboard
                  currentUser={currentUser}
                  leaveRequests={leaveRequests}
                  employees={employees}
                  onApprove={handleApproveLeave}
                  onReject={handleRejectLeave}
                />
              )
            )}

            {/* AI Chat Tab */}
            {activeTab === "chat" && (
              <AIChatPanel
                currentUser={currentUser}
                onAutofillLeave={handleAutofillLeave}
              />
            )}

            {/* Calendar Tab */}
            {activeTab === "calendar" && (
              <TeamCalendar
                employees={employees}
                leaveRequests={leaveRequests}
                holidays={holidays}
              />
            )}

            {/* HR Policies Tab */}
            {activeTab === "policy" && (
              <div id="hr-policies-rendered" className="bg-zinc-900/40 border border-white/5 rounded-2xl p-6 sm:p-8 shadow-2xl max-w-3xl mx-auto space-y-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[100px] -z-10"></div>
                <div>
                  <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                    <BookOpen className="text-blue-400 w-5.5 h-5.5" /> Corporate HR Handbook & Rules
                  </h2>
                  <p className="text-xs text-zinc-500">Official leave allocation regulations and blackout exceptions</p>
                </div>

                <div className="prose prose-invert prose-sm max-w-none text-zinc-300 divide-y divide-white/5 text-xs sm:text-sm space-y-6">
                  <div className="pt-4 first:pt-0 space-y-2">
                    <h3 className="text-sm font-semibold text-blue-400 uppercase tracking-wide">1. Annual Accrual & rollovers</h3>
                    <p className="leading-relaxed">
                      Every full-time employee accrues **20 days of paid Annual Leave** annually. A maximum of **5 days** of unused allowance can be rolled over to the next year; outstanding balances beyond 5 days expire on December 31st automatically. Leave requests should be made 2 weeks prior to booking.
                    </p>
                  </div>

                  <div className="pt-4 space-y-2">
                    <h3 className="text-sm font-semibold text-blue-400 uppercase tracking-wide">2. Sick Leave Regulations</h3>
                    <p className="leading-relaxed">
                      All staff are allocated **10 paid Sick Leave days** per year. For absences exceeding **2 consecutive business days**, a valid Medical Certificate (sick note) must be submitted via email to HR and attached to records. Managers must be notified by 9:00 AM.
                    </p>
                  </div>

                  <div className="pt-4 space-y-2">
                    <h3 className="text-sm font-semibold text-blue-400 uppercase tracking-wide">3. Paid Parental Leaves</h3>
                    <p className="leading-relaxed">
                      Birth mothers receive **16 weeks of fully paid Maternity Leave**, which can start up to 4 weeks before their expected due dates. Partners/fathers are entitled to **4 weeks of fully paid Paternity Leave**, which must be utilized within 12 months of childbirth.
                    </p>
                  </div>

                  <div className="pt-4 space-y-2">
                    <h3 className="text-sm font-semibold text-rose-400 uppercase tracking-wide flex items-center gap-1">
                      <ShieldAlert className="w-4 h-4 text-rose-400" /> 4. Blackout Periods & Freeze Dates
                    </h3>
                    <p className="leading-relaxed">
                      Certain weeks are strictly designated as **Blackout Periods** due to core launches and audit reports:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-zinc-450 font-mono text-[11px]">
                      <li>Q3 Launch Window: **September 25th to September 30th**</li>
                      <li>End of Year Accounting & Release Freeze: **December 15th to December 31st**</li>
                    </ul>
                    <p className="text-[11px] text-amber-400">
                      Requests during these periods trigger severe automated risk alerts and require Senior VP/Director-level manual overrides.
                    </p>
                  </div>

                  <div className="pt-4 space-y-2">
                    <h3 className="text-sm font-semibold text-blue-400 uppercase tracking-wide">5. Departmental 50% Coverage Constraint</h3>
                    <p className="leading-relaxed">
                      To safeguard business continuity, at least **50% of any single department** must remain active and present. If multiple coworkers apply for overlapping leaves, the AI assistant warns them of resource risks and suggests alternative dates. 
                    </p>
                    <p className="text-[11px] text-blue-400 font-mono">
                      Special Rule: DevOps must have at least one Senior or two general engineers active at all times. Both Bob and Charlie cannot be out concurrently.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="h-12 border-t border-white/5 bg-[#080808] flex items-center justify-between px-10 text-[10px] text-zinc-650 shrink-0">
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-1"><div className="w-1 h-1 rounded-full bg-emerald-500"></div><span>API: STABLE</span></div>
          <div className="flex items-center space-x-1"><div className="w-1 h-1 rounded-full bg-emerald-500"></div><span>RAG CLUSTER: ACTIVE</span></div>
          <div className="flex items-center space-x-1"><div className="w-1 h-1 rounded-full bg-blue-500"></div><span>MODEL: GEMINI-3.5-FLASH</span></div>
        </div>
        <div className="uppercase tracking-widest text-zinc-500">© 2026 Azure SmartLeave AI Systems</div>
      </footer>
    </div>
  );
}
