import React, { useState, useEffect } from "react";
import { Calendar, UserCheck, Sparkles, FileText, PlusCircle, AlertCircle, RefreshCw, CheckCircle, Clock, Bell, Info } from "lucide-react";
import { Employee, LeaveRequest, Holiday, Notification, LeaveType } from "../types";

interface EmployeeDashboardProps {
  currentUser: Employee;
  leaveRequests: LeaveRequest[];
  holidays: Holiday[];
  notifications: Notification[];
  onAddLeave: (leaveData: { leaveType: LeaveType; startDate: string; endDate: string; reason: string }) => Promise<void>;
  onMarkNotificationRead: (id: string) => Promise<void>;
  autofillDraft: { leaveType: LeaveType; startDate: string; endDate: string; reason: string } | null;
  clearAutofillDraft: () => void;
}

export default function EmployeeDashboard({
  currentUser,
  leaveRequests,
  holidays,
  notifications,
  onAddLeave,
  onMarkNotificationRead,
  autofillDraft,
  clearAutofillDraft
}: EmployeeDashboardProps) {
  // Form State
  const [leaveType, setLeaveType] = useState<LeaveType>("Annual");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Apply autofill draft if provided
  useEffect(() => {
    if (autofillDraft) {
      setLeaveType(autofillDraft.leaveType);
      setStartDate(autofillDraft.startDate);
      setEndDate(autofillDraft.endDate);
      setReason(autofillDraft.reason);
      setMessage({
        type: "success",
        text: "🪄 AI has drafted your leave request! Review the fields below and click Submit to request."
      });
    }
  }, [autofillDraft]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate || !reason.trim()) {
      setMessage({ type: "error", text: "Please fill in all form fields." });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      await onAddLeave({ leaveType, startDate, endDate, reason });
      setStartDate("");
      setEndDate("");
      setReason("");
      clearAutofillDraft();
      setMessage({
        type: "success",
        text: "🎉 Leave request submitted successfully! Your manager has been notified and AI is running risk analysis."
      });
    } catch (err: any) {
      console.error(err);
      setMessage({
        type: "error",
        text: err.message || "Failed to submit leave request. Check your balance or overlaps."
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getUnreadNotificationCount = () => {
    return notifications.filter(n => !n.read).length;
  };

  return (
    <div id="employee-dashboard-container" className="space-y-8">
      {/* Balances Board */}
      <div className="bg-zinc-900/40 border border-white/5 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[100px] -z-10"></div>
        <h3 className="text-sm font-semibold text-zinc-400 font-mono uppercase tracking-wider mb-4 flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-blue-400" /> Your Accrued Leave Balances
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Annual */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-5 relative overflow-hidden group">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs text-zinc-500 block">Annual Leave</span>
                <span className="text-4xl font-bold font-mono text-blue-400 mt-1 block">
                  {currentUser.leaveBalances.Annual} <span className="text-xs text-zinc-400 font-sans font-normal">days left</span>
                </span>
              </div>
              <span className="bg-blue-500/10 text-blue-400 text-[10px] px-2 py-0.5 rounded font-mono border border-blue-500/20">
                Accrued
              </span>
            </div>
            {/* Simple visual progress bar */}
            <div className="mt-4 h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500 rounded-full transition-all duration-500" 
                style={{ width: `${(currentUser.leaveBalances.Annual / 20) * 100}%` }}
              ></div>
            </div>
            <span className="text-[10px] text-zinc-500 mt-1.5 block">20 days total allowance per year</span>
          </div>

          {/* Sick */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-5 relative overflow-hidden group">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs text-zinc-500 block">Sick Leave</span>
                <span className="text-4xl font-bold font-mono text-orange-400 mt-1 block">
                  {currentUser.leaveBalances.Sick} <span className="text-xs text-zinc-400 font-sans font-normal">days left</span>
                </span>
              </div>
              <span className="bg-orange-500/10 text-orange-400 text-[10px] px-2 py-0.5 rounded font-mono border border-orange-500/20">
                Annual
              </span>
            </div>
            <div className="mt-4 h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-orange-500 rounded-full transition-all duration-500" 
                style={{ width: `${(currentUser.leaveBalances.Sick / 10) * 100}%` }}
              ></div>
            </div>
            <span className="text-[10px] text-zinc-500 mt-1.5 block">Requires certificate if absent &gt; 2 days</span>
          </div>

          {/* Parental */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-5 relative overflow-hidden group">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs text-zinc-500 block">Parental Leave</span>
                <span className="text-4xl font-bold font-mono text-emerald-400 mt-1 block">
                  {currentUser.leaveBalances.Parental} <span className="text-xs text-zinc-400 font-sans font-normal">days left</span>
                </span>
              </div>
              <span className="bg-emerald-500/10 text-emerald-400 text-[10px] px-2 py-0.5 rounded font-mono border border-emerald-500/20">
                Fully Paid
              </span>
            </div>
            <div className="mt-4 h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-500 rounded-full transition-all duration-500" 
                style={{ width: `${(currentUser.leaveBalances.Parental / 28) * 100}%` }}
              ></div>
            </div>
            <span className="text-[10px] text-zinc-500 mt-1.5 block">Maternity/Paternity paid allowance</span>
          </div>
        </div>
      </div>

      {/* Main Form & Notifications Dual Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Submit Request */}
        <div className="lg:col-span-7 bg-zinc-900/40 border border-white/5 rounded-2xl p-6 shadow-2xl space-y-5 relative overflow-hidden">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <PlusCircle className="text-blue-400 w-5 h-5" /> Request Time Off
              </h3>
              <p className="text-xs text-zinc-400">Fill the form manually or use our **SmartLeave AI assistant** to auto-fill</p>
            </div>
            {autofillDraft && (
              <button 
                onClick={clearAutofillDraft}
                className="text-[10px] text-rose-400 hover:text-rose-300 border border-rose-500/20 bg-rose-500/10 px-2.5 py-1 rounded transition font-semibold"
              >
                Clear Draft
              </button>
            )}
          </div>

          {message && (
            <div className={`p-4 rounded-xl border text-xs flex gap-2 ${
              message.type === "success" 
                ? "bg-blue-950/40 border-blue-500/20 text-blue-300" 
                : "bg-rose-950/40 border-rose-500/20 text-rose-300"
            }`}>
              <Info className={`w-4 h-4 shrink-0 ${message.type === "success" ? "text-blue-400" : "text-rose-400"}`} />
              <span>{message.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-[10px] uppercase font-mono text-zinc-400 block mb-1">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                  className="w-full bg-white/5 text-[#E0E0E0] border border-white/10 focus:border-blue-500/50 rounded-xl px-3.5 py-2.5 text-xs outline-none transition"
                >
                  <option value="Annual">Annual Leave</option>
                  <option value="Sick">Sick Leave</option>
                  <option value="Parental">Parental Leave</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-mono text-zinc-400 block mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-white/5 text-[#E0E0E0] border border-white/10 focus:border-blue-500/50 rounded-xl px-3.5 py-2.5 text-xs outline-none transition font-mono"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-mono text-zinc-400 block mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-white/5 text-[#E0E0E0] border border-white/10 focus:border-blue-500/50 rounded-xl px-3.5 py-2.5 text-xs outline-none transition font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase font-mono text-zinc-400 block mb-1">Reason / Comments</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain the reason for this request (e.g., medical visit, family vacation, summer relaxation)..."
                className="w-full bg-white/5 text-[#E0E0E0] border border-white/10 focus:border-blue-500/50 rounded-xl px-4 py-2.5 text-xs outline-none transition h-24 resize-none"
                required
              />
            </div>

            <button
              id="submit-leave-btn"
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 text-white disabled:text-zinc-500 font-medium text-xs py-3 rounded-xl transition duration-150 flex items-center justify-center gap-1.5 shadow-lg shadow-blue-600/20"
            >
              {submitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Submitting and checking overlaps...
                </>
              ) : (
                "Submit Leave Request"
              )}
            </button>
          </form>
        </div>

        {/* Right Side: Notifications feed */}
        <div className="lg:col-span-5 bg-zinc-900/40 border border-white/5 rounded-2xl p-6 shadow-2xl flex flex-col h-[380px]">
          <div className="flex justify-between items-center border-b border-white/5 pb-3 mb-4 shrink-0">
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
              <Bell className="text-blue-400 w-4 h-4" /> Notifications Feed
              {getUnreadNotificationCount() > 0 && (
                <span className="bg-blue-500 text-white font-bold font-mono text-[9px] px-1.5 py-0.5 rounded-full">
                  {getUnreadNotificationCount()} unread
                </span>
              )}
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {notifications.length === 0 ? (
              <div className="text-zinc-500 text-xs text-center py-12">No notifications found.</div>
            ) : (
              notifications.map((not) => (
                <div
                  key={not.id}
                  onClick={() => !not.read && onMarkNotificationRead(not.id)}
                  className={`p-3 rounded-xl border text-xs cursor-pointer transition ${
                    not.read 
                      ? "bg-black/20 border-white/5 text-zinc-500" 
                      : "bg-[#0a0a0a] border-blue-500/25 text-zinc-200 hover:border-blue-500/45"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <p className="leading-relaxed">{not.message}</p>
                    {!not.read && (
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" title="Unread"></span>
                    )}
                  </div>
                  <span className="text-[9px] text-zinc-500 font-mono mt-1.5 block">
                    {new Date(not.createdAt).toLocaleDateString()} at {new Date(not.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Leave Request History Table */}
      <div className="bg-zinc-900/40 border border-white/5 rounded-2xl p-6 shadow-2xl space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <FileText className="text-blue-400 w-5 h-5" />
            Your Leave History
          </h3>
          <p className="text-xs text-zinc-400">Track and review the status and details of your previous leave applications</p>
        </div>

        {leaveRequests.filter(r => r.employeeId === currentUser.id).length === 0 ? (
          <div className="text-center text-zinc-500 text-xs py-8">You have not submitted any leave requests yet.</div>
        ) : (
          <div className="border border-white/5 rounded-xl overflow-hidden bg-[#0a0a0a]">
            <table className="w-full text-left text-xs text-zinc-300">
              <thead className="bg-zinc-900/80 text-zinc-400 border-b border-white/5 font-mono text-[10px] uppercase">
                <tr>
                  <th className="p-3">Type</th>
                  <th className="p-3">Dates Requested</th>
                  <th className="p-3">Total Workdays</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Manager Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {leaveRequests
                  .filter((r) => r.employeeId === currentUser.id)
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((r) => (
                    <tr key={r.id} className="hover:bg-zinc-900/30 transition">
                      <td className="p-3">
                        <span className="bg-zinc-800/60 border border-white/10 px-2 py-0.5 rounded text-[10px] text-zinc-400 font-mono font-semibold">
                          {r.leaveType}
                        </span>
                      </td>
                      <td className="p-3 text-zinc-400">{r.startDate} to {r.endDate}</td>
                      <td className="p-3 font-mono text-blue-400 font-semibold">{r.daysRequested} days</td>
                      <td className="p-3 text-zinc-300 truncate max-w-xs" title={r.reason}>{r.reason || "No explanation provided"}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                          r.status === "Approved" 
                            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                            : r.status === "Pending"
                            ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                            : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                        }`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="p-3 text-zinc-400 italic">
                        {r.status === "Pending" ? "Review ongoing" : r.managerComments || "Approved without comment"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
