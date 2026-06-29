import React, { useState, useEffect } from "react";
import { Check, X, ShieldAlert, Clock, Sparkles, RefreshCw, Send, Mail, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { Employee, LeaveRequest, ManagerInsights } from "../types";

interface ManagerDashboardProps {
  currentUser: Employee;
  leaveRequests: LeaveRequest[];
  employees: Employee[];
  onApprove: (id: string, comments: string) => Promise<void>;
  onReject: (id: string, comments: string) => Promise<void>;
}

export default function ManagerDashboard({ currentUser, leaveRequests, employees, onApprove, onReject }: ManagerDashboardProps) {
  const [expandedRequestId, setExpandedRequestId] = useState<string | null>(null);
  const [managerComments, setManagerComments] = useState<{ [key: string]: string }>({});
  const [aiInsights, setAiInsights] = useState<{ [key: string]: ManagerInsights }>({});
  const [loadingInsights, setLoadingInsights] = useState<{ [key: string]: boolean }>({});
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Filter requests that fall under manager's authority (DevOps or HR)
  const isHR = currentUser.role === "HR";
  const managedRequests = leaveRequests.filter((r) => {
    if (isHR) return true; // HR sees everything
    // DevOps Manager sees only DevOps department
    return r.department === currentUser.department;
  });

  const pendingRequests = managedRequests.filter((r) => r.status === "Pending");
  const processedRequests = managedRequests.filter((r) => r.status !== "Pending");

  // Fetch AI manager insights for a request when expanded
  const fetchAiInsights = async (reqId: string) => {
    if (aiInsights[reqId] || loadingInsights[reqId]) return;

    setLoadingInsights((prev) => ({ ...prev, [reqId]: true }));
    try {
      const res = await fetch(`/api/ai/manager-insights/${reqId}`);
      if (!res.ok) throw new Error("Failed to load insights");
      const data = await res.json();
      setAiInsights((prev) => ({ ...prev, [reqId]: data }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingInsights((prev) => ({ ...prev, [reqId]: false }));
    }
  };

  const handleExpand = (reqId: string) => {
    if (expandedRequestId === reqId) {
      setExpandedRequestId(null);
    } else {
      setExpandedRequestId(reqId);
      fetchAiInsights(reqId);
    }
  };

  const handleAction = async (id: string, type: "approve" | "reject") => {
    setProcessingId(id);
    const comments = managerComments[id] || "";
    try {
      if (type === "approve") {
        await onApprove(id, comments);
      } else {
        await onReject(id, comments);
      }
      setExpandedRequestId(null);
    } catch (err) {
      console.error(err);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div id="manager-dashboard-container" className="space-y-8">
      {/* Metrics Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-zinc-900/40 border border-white/5 rounded-2xl p-5 shadow-2xl flex items-center justify-between relative overflow-hidden">
          <div>
            <span className="text-xs text-zinc-400 font-mono uppercase block">Pending Actions</span>
            <span className="text-3xl font-bold font-mono text-white">{pendingRequests.length}</span>
            <span className="text-[10px] text-zinc-500 block mt-1">Requires your prompt review</span>
          </div>
          <div className="w-12 h-12 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <Clock className="w-6 h-6 animate-pulse" />
          </div>
        </div>

        <div className="bg-zinc-900/40 border border-white/5 rounded-2xl p-5 shadow-2xl flex items-center justify-between relative overflow-hidden">
          <div>
            <span className="text-xs text-zinc-400 font-mono uppercase block">Active Coverage Rule</span>
            <span className="text-3xl font-bold text-blue-400">50% Minimum</span>
            <span className="text-[10px] text-zinc-500 block mt-1">AI monitors overlapping schedules</span>
          </div>
          <div className="w-12 h-12 bg-blue-600/15 rounded-xl border border-blue-500/30 text-blue-400 flex items-center justify-center">
            <Check className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-zinc-900/40 border border-white/5 rounded-2xl p-5 shadow-2xl flex items-center justify-between relative overflow-hidden">
          <div>
            <span className="text-xs text-zinc-400 font-mono uppercase block">Department Staff</span>
            <span className="text-3xl font-bold font-mono text-white">
              {employees.filter((e) => isHR || e.department === currentUser.department).length} Active
            </span>
            <span className="text-[10px] text-zinc-500 block mt-1">Across all tracked roles</span>
          </div>
          <div className="w-12 h-12 bg-blue-600/15 rounded-xl border border-blue-500/30 text-blue-400 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Pending Leave Requests */}
      <div className="bg-zinc-900/40 border border-white/5 rounded-2xl p-6 shadow-2xl space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Clock className="text-amber-400 w-5 h-5" />
            Pending Approvals & AI Assessments
          </h3>
          <p className="text-xs text-zinc-400">Review employee requests enhanced with live AI risk analysis and calendar optimization warnings</p>
        </div>

        {pendingRequests.length === 0 ? (
          <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-8 text-center text-zinc-400 text-sm">
            🎉 Great job! No pending leave requests to process for your department.
          </div>
        ) : (
          <div className="space-y-4">
            {pendingRequests.map((req) => {
              const emp = employees.find((e) => e.id === req.employeeId);
              const isExpanded = expandedRequestId === req.id;
              const insights = aiInsights[req.id];
              const loading = loadingInsights[req.id];

              return (
                <div key={req.id} className="bg-[#0a0a0a] border border-white/5 rounded-xl overflow-hidden hover:border-blue-500/30 transition duration-150">
                  {/* Summary Card Bar */}
                  <div
                    onClick={() => handleExpand(req.id)}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row justify-between sm:items-center gap-4 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3">
                      <img src={emp?.avatar} alt={req.employeeName} className="w-10 h-10 rounded-full object-cover border border-white/10" />
                      <div>
                        <h4 className="font-semibold text-white text-sm">{req.employeeName}</h4>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400 mt-0.5">
                          <span className="bg-zinc-800/60 px-2 py-0.5 rounded text-[10px] font-mono border border-white/10 font-semibold text-zinc-300">
                            {req.leaveType}
                          </span>
                          <span>•</span>
                          <span>{req.startDate} to {req.endDate}</span>
                          <span>•</span>
                          <span className="text-blue-400 font-mono font-semibold">{req.daysRequested} working days</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      {/* Risk analysis indicator */}
                      <span className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded-full border ${
                        req.riskAnalysis?.conflictRisk === "Critical" || req.riskAnalysis?.conflictRisk === "High"
                          ? "bg-rose-500/15 border-rose-500/30 text-rose-400"
                          : req.riskAnalysis?.conflictRisk === "Medium"
                          ? "bg-amber-500/15 border-amber-500/30 text-amber-400"
                          : "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                      }`}>
                        Risk: {req.riskAnalysis?.conflictRisk || "Low"}
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
                    </div>
                  </div>

                  {/* Expanded AI Insights & Actions */}
                  {isExpanded && (
                    <div className="border-t border-white/5 bg-zinc-950/20 p-5 sm:p-6 space-y-6">
                      <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4">
                        <span className="text-zinc-500 block text-[10px] uppercase font-mono tracking-wider">Employee Statement</span>
                        <p className="text-zinc-200 text-sm mt-1">"{req.reason || "No reason specified."}"</p>
                      </div>

                      {/* AI Agent Analysis Block */}
                      <div className="bg-zinc-900/60 border border-blue-500/20 rounded-xl p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-blue-400 flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" /> AI Manager Assistant Copilot
                          </span>
                          <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded">
                            Azure AI Copilot Evaluation
                          </span>
                        </div>

                        {loading ? (
                          <div className="py-4 flex items-center gap-2.5 text-xs text-zinc-400 justify-center">
                            <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
                            <span>Computing coverage trends, previous balances, and policy risks...</span>
                          </div>
                        ) : insights ? (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                            <div className="space-y-3">
                              <div>
                                <span className="text-zinc-500 text-[10px] uppercase font-mono block">Coverage Analysis</span>
                                <p className="text-zinc-300 mt-1 leading-relaxed">{insights.coverageAnalysis}</p>
                              </div>
                              <div>
                                <span className="text-zinc-500 text-[10px] uppercase font-mono block">Policy Risk Checklist</span>
                                <p className="text-zinc-300 mt-1 leading-relaxed">{insights.policyRiskEvaluation}</p>
                              </div>
                            </div>

                            <div className="space-y-3 border-t lg:border-t-0 lg:border-l border-white/5 lg:pl-5">
                              <div>
                                <span className="text-blue-400 text-[10px] uppercase font-mono block font-bold">AI Decision Recommendation</span>
                                <p className="text-zinc-100 mt-1 font-medium bg-[#0a0a0a] p-2.5 border border-white/5 rounded-lg">{insights.aiDecisionRecommendation}</p>
                              </div>

                              <div className="space-y-2">
                                <span className="text-zinc-500 text-[10px] uppercase font-mono block flex items-center gap-1"><Mail className="w-3 h-3" /> Communication Emails Generated</span>
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    onClick={() => setManagerComments((prev) => ({ ...prev, [req.id]: insights.draftEmailApproved.substring(0, 150) + "..." }))}
                                    className="bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 text-[10px] py-1.5 px-2 rounded hover:text-blue-400 transition"
                                    title="Copy draft approval comments to input field below"
                                  >
                                    Apply Approved Email
                                  </button>
                                  <button
                                    onClick={() => setManagerComments((prev) => ({ ...prev, [req.id]: insights.draftEmailRejected.substring(0, 150) + "..." }))}
                                    className="bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 text-[10px] py-1.5 px-2 rounded hover:text-rose-400 transition"
                                    title="Copy draft rejection comments to input field below"
                                  >
                                    Apply Rejected Email
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-rose-400">Failed to load automated AI analysis.</p>
                        )}
                      </div>

                      {/* Input comments & actions */}
                      <div className="space-y-3 pt-3 border-t border-white/5">
                        <div>
                          <label className="text-[10px] uppercase font-mono text-zinc-400 block mb-1">Decision Comments / Feedback</label>
                          <textarea
                            value={managerComments[req.id] || ""}
                            onChange={(e) => setManagerComments((prev) => ({ ...prev, [req.id]: e.target.value }))}
                            placeholder="Enter approval conditions, feedback, or custom comments (or apply AI templates above)..."
                            className="w-full bg-white/5 text-[#E0E0E0] border border-white/10 focus:border-blue-500/50 rounded-xl px-4 py-2.5 text-xs outline-none transition h-20"
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            id={`reject-btn-${req.id}`}
                            onClick={() => handleAction(req.id, "reject")}
                            disabled={processingId !== null}
                            className="bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 text-xs font-semibold px-4 py-2 rounded-xl transition duration-150 flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject Request
                          </button>
                          <button
                            id={`approve-btn-${req.id}`}
                            onClick={() => handleAction(req.id, "approve")}
                            disabled={processingId !== null}
                            className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium px-4 py-2 rounded-xl transition duration-150 flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve & Update Balance
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Audit & Logs */}
      <div className="bg-zinc-900/40 border border-white/5 rounded-2xl p-6 shadow-2xl space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Check className="text-blue-400 w-5 h-5" />
            Decision History Log
          </h3>
          <p className="text-xs text-zinc-400">Archived history of completed leave request approvals and rejections</p>
        </div>

        {processedRequests.length === 0 ? (
          <div className="text-center text-zinc-500 text-xs py-4">No leave requests have been completed yet.</div>
        ) : (
          <div className="border border-white/5 rounded-xl overflow-hidden bg-[#0a0a0a]">
            <table className="w-full text-left text-xs text-zinc-300">
              <thead className="bg-zinc-900/80 text-zinc-400 border-b border-white/5 font-mono text-[10px] uppercase">
                <tr>
                  <th className="p-3">Employee</th>
                  <th className="p-3">Dates</th>
                  <th className="p-3">Days</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Approver Comments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {processedRequests.map((r) => (
                  <tr key={r.id} className="hover:bg-zinc-900/30 transition">
                    <td className="p-3 font-semibold text-white">{r.employeeName}</td>
                    <td className="p-3 text-zinc-400">{r.startDate} to {r.endDate}</td>
                    <td className="p-3 font-mono text-blue-400 font-semibold">{r.daysRequested}</td>
                    <td className="p-3">
                      <span className="bg-zinc-800 border border-white/5 px-2 py-0.5 rounded text-[10px] text-zinc-450 font-mono">
                        {r.leaveType}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                        r.status === "Approved" 
                          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                          : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3 text-zinc-400 italic line-clamp-1 max-w-xs">{r.managerComments || "No comment."}</td>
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
