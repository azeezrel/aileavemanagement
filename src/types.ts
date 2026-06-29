export type LeaveType = "Annual" | "Sick" | "Parental";

export type LeaveStatus = "Pending" | "Approved" | "Rejected";

export interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  role: "Employee" | "Manager" | "HR";
  title: string;
  avatar: string;
  leaveBalances: {
    Annual: number;
    Sick: number;
    Parental: number;
  };
}

export interface RiskAnalysis {
  conflictRisk: "Low" | "Medium" | "High" | "Critical";
  blackoutCheck: string;
  coverageCheck: string;
  recommendation: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  managerComments: string;
  createdAt: string;
  daysRequested: number;
  riskAnalysis?: RiskAnalysis;
  managerSummary?: string;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  type: "public" | "blackout";
  endDate?: string;
}

export interface Notification {
  id: string;
  employeeId: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
  autofill?: {
    leaveType?: LeaveType;
    startDate?: string;
    endDate?: string;
    reason?: string;
  } | null;
  recommendation?: string;
  detectedRisk?: string;
  sentiment?: string;
  category?: string;
}

export interface ManagerInsights {
  coverageAnalysis: string;
  policyRiskEvaluation: string;
  aiDecisionRecommendation: string;
  draftEmailApproved: string;
  draftEmailRejected: string;
}
