import React, { useState } from "react";
import { Calendar, ShieldAlert, Sparkles, AlertTriangle, Check, Clock, Eye, Flag } from "lucide-react";
import { Employee, LeaveRequest, Holiday } from "../types";

interface TeamCalendarProps {
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  holidays: Holiday[];
}

export default function TeamCalendar({ employees, leaveRequests, holidays }: TeamCalendarProps) {
  const [selectedMonth, setSelectedMonth] = useState<number>(7); // August 2026 (1-indexed, so August is 8, July is 7)

  const months = [
    { value: 6, label: "June 2026" },
    { value: 7, label: "July 2026" },
    { value: 8, label: "August 2026" },
    { value: 9, label: "September 2026" },
    { value: 12, label: "December 2026" }
  ];

  // Get total days in month
  const getDaysInMonth = (year: number, month: number) => new Date(year, month, 0).getDate();
  const year = 2026;
  const daysInMonth = getDaysInMonth(year, selectedMonth);
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  // Get weekday name
  const getWeekday = (dayNum: number) => {
    const d = new Date(year, selectedMonth - 1, dayNum);
    return d.toLocaleDateString("en-US", { weekday: "short" });
  };

  const getIsWeekend = (dayNum: number) => {
    const d = new Date(year, selectedMonth - 1, dayNum);
    const day = d.getDay();
    return day === 0 || day === 6; // 0 Sunday, 6 Saturday
  };

  const formatDayNum = (dayNum: number) => {
    return dayNum < 10 ? `0${dayNum}` : `${dayNum}`;
  };

  const formatMonthNum = (monthNum: number) => {
    return monthNum < 10 ? `0${monthNum}` : `${monthNum}`;
  };

  const getHolidayForDay = (dayNum: number) => {
    const dateStr = `${year}-${formatMonthNum(selectedMonth)}-${formatDayNum(dayNum)}`;
    return holidays.find(h => {
      if (h.type === "public") {
        return h.date === dateStr;
      } else if (h.type === "blackout" && h.endDate) {
        // Range check
        const d = new Date(dateStr);
        const s = new Date(h.date);
        const e = new Date(h.endDate);
        return d >= s && d <= e;
      }
      return h.date === dateStr;
    });
  };

  // Check if an employee is on leave for a given day
  const getLeaveForEmployeeAndDay = (empId: string, dayNum: number) => {
    const dateStr = `${year}-${formatMonthNum(selectedMonth)}-${formatDayNum(dayNum)}`;
    const checkDate = new Date(dateStr);

    return leaveRequests.find(r => {
      if (r.employeeId !== empId) return false;
      if (r.status !== "Approved" && r.status !== "Pending") return false;
      const start = new Date(r.startDate);
      const end = new Date(r.endDate);
      return checkDate >= start && checkDate <= end;
    });
  };

  return (
    <div id="team-calendar-container" className="bg-zinc-900/40 border border-white/5 rounded-2xl p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Calendar className="text-blue-400 w-5 h-5" />
            Team Availability Timeline
          </h3>
          <p className="text-xs text-zinc-400">Track overlap, department 50% coverage, and company blackout dates</p>
        </div>

        {/* Month Selector */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {months.map((m) => (
            <button
              key={m.value}
              onClick={() => setSelectedMonth(m.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition shrink-0 ${
                selectedMonth === m.value
                  ? "bg-blue-600 text-white border-blue-500/50 shadow-lg shadow-blue-500/10"
                  : "bg-white/5 text-zinc-400 border-white/5 hover:text-white hover:bg-white/10"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="bg-[#0a0a0a] rounded-xl p-3 border border-white/5 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-zinc-300">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-blue-600/15 border border-blue-500/30 block"></span>
          <span>Approved Leave</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-amber-500/15 border border-amber-500/30 block"></span>
          <span>Pending Approval</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-indigo-500/15 border border-indigo-500/30 block"></span>
          <span>Public Holiday</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-rose-500/15 border border-rose-500/30 block"></span>
          <span>Blackout Period (High Risk)</span>
        </div>
      </div>

      {/* Gantt Timeline Board */}
      <div className="border border-white/5 rounded-xl overflow-hidden bg-[#0a0a0a]">
        <div className="overflow-x-auto">
          <div className="min-w-[800px]">
            {/* Header: Month Days */}
            <div className="grid grid-cols-12 border-b border-white/5 bg-zinc-900/40">
              <div className="col-span-3 p-3 border-r border-white/5 flex items-center">
                <span className="text-xs font-semibold text-zinc-450">Team Member / Dept</span>
              </div>
              <div className="col-span-9 p-3 grid grid-flow-col auto-cols-max gap-1">
                {daysArray.map((day) => {
                  const isWeekend = getIsWeekend(day);
                  const holiday = getHolidayForDay(day);
                  return (
                    <div
                      key={day}
                      className={`w-7 text-center select-none ${isWeekend ? "bg-white/5" : ""}`}
                    >
                      <span className={`block text-[9px] font-mono leading-none ${isWeekend ? "text-zinc-650" : "text-zinc-500"}`}>
                        {getWeekday(day).substring(0, 1)}
                      </span>
                      <span
                        className={`block text-xs font-mono font-semibold mt-1 rounded ${
                          holiday?.type === "public"
                            ? "text-indigo-450"
                            : holiday?.type === "blackout"
                            ? "text-rose-400"
                            : isWeekend
                            ? "text-zinc-550"
                            : "text-zinc-300"
                        }`}
                        title={holiday?.name}
                      >
                        {day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Timelines by Employee */}
            <div className="divide-y divide-white/5">
              {employees.map((emp) => (
                <div key={emp.id} className="grid grid-cols-12 hover:bg-zinc-900/20 transition">
                  {/* Left profile info */}
                  <div className="col-span-3 p-3 border-r border-white/5 flex items-center gap-2">
                    <img src={emp.avatar} alt={emp.name} className="w-6 h-6 rounded-full object-cover border border-white/10" />
                    <div>
                      <div className="text-xs font-semibold text-white line-clamp-1">{emp.name}</div>
                      <div className="text-[10px] text-zinc-500 flex items-center gap-1">
                        <span className="bg-zinc-800 px-1.5 py-0.5 rounded font-mono uppercase text-zinc-400">{emp.department}</span>
                        <span className="truncate">{emp.title}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right timeline grid */}
                  <div className="col-span-9 p-3 grid grid-flow-col auto-cols-max gap-1">
                    {daysArray.map((day) => {
                      const isWeekend = getIsWeekend(day);
                      const holiday = getHolidayForDay(day);
                      const leave = getLeaveForEmployeeAndDay(emp.id, day);

                      // Style resolution
                      let cellClass = "bg-zinc-900/10 border-white/5";
                      let tooltip = `${emp.name} is active.`;

                      if (holiday?.type === "blackout") {
                        cellClass = "bg-rose-500/10 border border-rose-500/20 text-rose-400";
                        tooltip = `Blackout: ${holiday.name}`;
                      } else if (holiday?.type === "public") {
                        cellClass = "bg-indigo-500/10 border border-indigo-500/20 text-indigo-400";
                        tooltip = `Public Holiday: ${holiday.name}`;
                      }

                      if (leave) {
                        const isApproved = leave.status === "Approved";
                        cellClass = isApproved
                          ? "bg-blue-600/15 border border-blue-500/30 text-blue-400"
                          : "bg-amber-500/10 border border-amber-500/20 text-amber-400";
                        tooltip = `${isApproved ? "Approved" : "Pending"} ${leave.leaveType} Leave: "${leave.reason}"`;
                      } else if (isWeekend && holiday?.type !== "blackout") {
                        cellClass = "bg-white/5 border-white/5";
                      }

                      return (
                        <div
                          key={day}
                          className={`w-7 h-7 rounded flex items-center justify-center text-[10px] cursor-help relative group transition hover:scale-105 ${cellClass}`}
                          title={tooltip}
                        >
                          {leave ? (
                            leave.status === "Approved" ? (
                              <Check className="w-2.5 h-2.5 text-blue-400" />
                            ) : (
                              <Clock className="w-2.5 h-2.5 text-amber-400 animate-pulse" />
                            )
                          ) : holiday?.type === "blackout" ? (
                            <Flag className="w-2.5 h-2.5 text-rose-400" />
                          ) : null}

                          {/* Float Tooltip */}
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-48 bg-[#0a0a0a] border border-white/10 text-zinc-200 text-[10px] rounded p-2 opacity-0 pointer-events-none group-hover:opacity-100 transition duration-150 z-50 shadow-2xl">
                            <p className="font-semibold">{emp.name}</p>
                            <p className="text-[9px] text-zinc-500">{getWeekday(day)}, {selectedMonth}/{day}</p>
                            <p className="mt-1 border-t border-white/5 pt-1 text-blue-400">{tooltip}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Holiday highlight info card */}
      <div className="bg-[#0a0a0a] border border-white/5 rounded-xl p-4 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
        <div className="flex gap-3 items-start">
          <div className="bg-blue-600/15 p-2 rounded-lg border border-blue-500/30 text-blue-400 shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-white">AI Recommendation Highlight</h4>
            <p className="text-[11px] text-zinc-400 max-w-xl leading-relaxed">
              Notice <strong className="text-blue-400">August 10th</strong> is the Summer Holiday public holiday. If you book leave for August 11 - 14, you get <strong className="text-blue-400">9 days of continuous rest</strong> (from Saturday August 8th to Sunday August 16th) while only spending <strong className="text-blue-400">4 annual leave days</strong>! Chat with the SmartLeave Assistant to apply this optimization directly.
            </p>
          </div>
        </div>
        <div className="text-[10px] bg-white/5 border border-white/10 px-2.5 py-1 rounded text-zinc-400 font-mono self-end md:self-auto shrink-0">
          Smart Calendar Optimization
        </div>
      </div>
    </div>
  );
}
