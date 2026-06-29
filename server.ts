import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Load and setup database path
const DB_PATH = path.join(process.cwd(), "src", "data", "db.json");
const POLICY_PATH = path.join(process.cwd(), "src", "data", "hr_policy.md");

function readDb() {
  try {
    const data = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading database file, using fallback:", err);
    return { employees: [], leaveRequests: [], holidays: [], notifications: [] };
  }
}

function writeDb(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing database file:", err);
  }
}

// Lazy load Gemini Client to prevent crash if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY is not configured or has default placeholder value.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Utility to calculate working days requested (excluding weekends and public holidays)
function calculateWorkingDays(startDateStr: string, endDateStr: string, holidays: any[]): number {
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 1;

  let count = 0;
  const current = new Date(start);

  while (current <= end) {
    const dayOfWeek = current.getDay();
    // Exclude Sunday (0) and Saturday (6)
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      const dateString = current.toISOString().split('T')[0];
      const isPublicHoliday = holidays.some(h => h.date === dateString && h.type === "public");
      if (!isPublicHoliday) {
        count++;
      }
    }
    current.setDate(current.getDate() + 1);
  }
  return count > 0 ? count : 1;
}

// API Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date() });
});

// Employees
app.get("/api/employees", (req, res) => {
  const db = readDb();
  res.json(db.employees);
});

app.get("/api/employees/:id", (req, res) => {
  const db = readDb();
  const emp = db.employees.find((e: any) => e.id === req.params.id);
  if (!emp) return res.status(404).json({ error: "Employee not found" });
  res.json(emp);
});

// Leave Requests
app.get("/api/leaves", (req, res) => {
  const db = readDb();
  const { employeeId } = req.query;
  if (employeeId) {
    const userLeaves = db.leaveRequests.filter((l: any) => l.employeeId === employeeId);
    return res.json(userLeaves);
  }
  res.json(db.leaveRequests);
});

app.post("/api/leaves", (req, res) => {
  const db = readDb();
  const { employeeId, leaveType, startDate, endDate, reason } = req.body;

  const emp = db.employees.find((e: any) => e.id === employeeId);
  if (!emp) return res.status(404).json({ error: "Employee not found" });

  const daysRequested = calculateWorkingDays(startDate, endDate, db.holidays);

  // Check if balance is sufficient
  const currentBalance = emp.leaveBalances[leaveType] || 0;
  if (currentBalance < daysRequested && leaveType !== "Sick") {
    // Sick leave doesn't block request but might show warning
    return res.status(400).json({ error: `Insufficient ${leaveType} balance. Requested: ${daysRequested}, Available: ${currentBalance}` });
  }

  // Basic Conflict Risk Detection (System Rules)
  let conflictRisk = "Low";
  let blackoutCheck = "No conflicts";
  let coverageCheck = "Adequate team coverage.";
  
  // 1. Blackout periods check
  const start = new Date(startDate);
  const end = new Date(endDate);
  db.holidays.forEach((hol: any) => {
    if (hol.type === "blackout") {
      const bStart = new Date(hol.date);
      const bEnd = new Date(hol.endDate || hol.date);
      if ((start >= bStart && start <= bEnd) || (end >= bStart && end <= bEnd) || (start <= bStart && end >= bEnd)) {
        conflictRisk = "High";
        blackoutCheck = `Overlaps with company Blackout Period: ${hol.name}`;
      }
    }
  });

  // 2. Department overlap check
  const deptMembers = db.employees.filter((e: any) => e.department === emp.department && e.id !== emp.id);
  const overlappingRequests = db.leaveRequests.filter((r: any) => {
    if (r.status !== "Approved" && r.status !== "Pending") return false;
    const rStart = new Date(r.startDate);
    const rEnd = new Date(r.endDate);
    const empFromDb = db.employees.find((e: any) => e.id === r.employeeId);
    if (!empFromDb || empFromDb.department !== emp.department) return false;
    
    return ((start >= rStart && start <= rEnd) || (end >= rStart && end <= rEnd) || (start <= rStart && end >= rEnd));
  });

  if (overlappingRequests.length > 0) {
    const conflictNames = overlappingRequests.map((r: any) => r.employeeName).join(", ");
    coverageCheck = `Overlap with current request(s) by: ${conflictNames}.`;
    
    // Check DevOps 50% Rule or specific constraints
    if (emp.department === "DevOps") {
      conflictRisk = "Critical";
      coverageCheck = `DevOps Constraint Violation: Both ${emp.name} and ${conflictNames} would be absent simultaneously. This violates the 50% Active DevOps coverage rule.`;
    } else {
      const percentAbsent = ((overlappingRequests.length + 1) / (deptMembers.length + 1)) * 100;
      if (percentAbsent >= 50) {
        conflictRisk = "Medium";
        coverageCheck = `Department Absence exceeds 50%: ${overlappingRequests.length + 1} of ${deptMembers.length + 1} members requested leave during this period.`;
      }
    }
  }

  const newRequest = {
    id: `req-${Date.now()}`,
    employeeId,
    employeeName: emp.name,
    department: emp.department,
    leaveType,
    startDate,
    endDate,
    reason,
    status: "Pending",
    managerComments: "",
    createdAt: new Date().toISOString(),
    daysRequested,
    riskAnalysis: {
      conflictRisk,
      blackoutCheck,
      coverageCheck,
      recommendation: conflictRisk === "High" || conflictRisk === "Critical" 
        ? "Not recommended. Re-route dates or require Senior Director manual review." 
        : "Standard approval recommended. Team coverage is sufficient."
    },
    managerSummary: `${emp.name} requested ${daysRequested} days of ${leaveType} leave. Coverage check indicates ${conflictRisk} risk level.`
  };

  db.leaveRequests.push(newRequest);

  // Add Notification to manager (Bob Sterling)
  db.notifications.push({
    id: `not-${Date.now()}-m`,
    employeeId: "emp-2", // Bob (Manager)
    message: `New pending ${leaveType} leave request from ${emp.name} (${startDate} to ${endDate}).`,
    read: false,
    createdAt: new Date().toISOString()
  });

  // Add Notification to employee
  db.notifications.push({
    id: `not-${Date.now()}-e`,
    employeeId: emp.id,
    message: `Your ${leaveType} leave request for ${startDate} to ${endDate} (${daysRequested} working days) has been submitted.`,
    read: false,
    createdAt: new Date().toISOString()
  });

  writeDb(db);
  res.status(201).json(newRequest);
});

// Approve/Reject Leave Request
app.post("/api/leaves/:id/approve", (req, res) => {
  const db = readDb();
  const { id } = req.params;
  const { comments } = req.body;

  const requestIdx = db.leaveRequests.findIndex((r: any) => r.id === id);
  if (requestIdx === -1) return res.status(404).json({ error: "Leave request not found" });

  const request = db.leaveRequests[requestIdx];
  if (request.status !== "Pending") return res.status(400).json({ error: `Request already processed. Status: ${request.status}` });

  const emp = db.employees.find((e: any) => e.id === request.employeeId);
  if (!emp) return res.status(404).json({ error: "Employee not found for this request" });

  // Deduct balance
  const leaveType = request.leaveType;
  const days = request.daysRequested;
  const currentBal = emp.leaveBalances[leaveType] || 0;
  
  if (currentBal < days && leaveType !== "Sick") {
    return res.status(400).json({ error: `Cannot approve. Employee has insufficient balance (${currentBal} days) for this ${days}-day request.` });
  }

  // Update request status
  request.status = "Approved";
  request.managerComments = comments || "Approved by Manager.";
  
  // Deduct from employee leaveBalances
  emp.leaveBalances[leaveType] = Math.max(0, currentBal - days);

  // Create Notification for employee
  db.notifications.push({
    id: `not-${Date.now()}`,
    employeeId: emp.id,
    message: `Your ${leaveType} leave request from ${request.startDate} to ${request.endDate} was APPROVED. Balance updated: ${emp.leaveBalances[leaveType]} days.`,
    read: false,
    createdAt: new Date().toISOString()
  });

  writeDb(db);
  res.json({ message: "Request approved successfully", request, employee: emp });
});

app.post("/api/leaves/:id/reject", (req, res) => {
  const db = readDb();
  const { id } = req.params;
  const { comments } = req.body;

  const requestIdx = db.leaveRequests.findIndex((r: any) => r.id === id);
  if (requestIdx === -1) return res.status(404).json({ error: "Leave request not found" });

  const request = db.leaveRequests[requestIdx];
  if (request.status !== "Pending") return res.status(400).json({ error: `Request already processed. Status: ${request.status}` });

  request.status = "Rejected";
  request.managerComments = comments || "Rejected by Manager.";

  // Create Notification for employee
  db.notifications.push({
    id: `not-${Date.now()}`,
    employeeId: request.employeeId,
    message: `Your ${request.leaveType} leave request from ${request.startDate} to ${request.endDate} was REJECTED. Comments: "${request.managerComments}"`,
    read: false,
    createdAt: new Date().toISOString()
  });

  writeDb(db);
  res.json({ message: "Request rejected successfully", request });
});

// Public Holidays List
app.get("/api/holidays", (req, res) => {
  const db = readDb();
  res.json(db.holidays);
});

// Notifications
app.get("/api/notifications", (req, res) => {
  const db = readDb();
  const { employeeId } = req.query;
  if (!employeeId) return res.status(400).json({ error: "employeeId is required" });

  const userNots = db.notifications.filter((n: any) => n.employeeId === employeeId);
  res.json(userNots);
});

app.post("/api/notifications/:id/read", (req, res) => {
  const db = readDb();
  const not = db.notifications.find((n: any) => n.id === req.params.id);
  if (!not) return res.status(404).json({ error: "Notification not found" });

  not.read = true;
  writeDb(db);
  res.json(not);
});

// ----------------------------------------------------
// AI AGENT / CHAT ENDPOINT (with Server-Side Gemini RAG)
// ----------------------------------------------------
app.post("/api/ai/chat", async (req, res) => {
  const { userId, message, chatHistory } = req.body;
  if (!userId || !message) {
    return res.status(400).json({ error: "userId and message are required" });
  }

  try {
    const db = readDb();
    const emp = db.employees.find((e: any) => e.id === userId);
    if (!emp) return res.status(404).json({ error: "Employee profile not found" });

    // Load HR policy
    let hrPolicyText = "";
    try {
      hrPolicyText = fs.readFileSync(POLICY_PATH, "utf-8");
    } catch (err) {
      hrPolicyText = "HR policy files not accessible. Default to 20 days annual, 10 days sick leave.";
    }

    // Formulate database state context for Gemini
    const teamMembers = db.employees.filter((e: any) => e.department === emp.department);
    const activeLeaves = db.leaveRequests.filter((r: any) => r.status === "Approved" || r.status === "Pending");
    const holidaysList = db.holidays;

    const databaseContext = {
      currentUser: {
        id: emp.id,
        name: emp.name,
        email: emp.email,
        department: emp.department,
        role: emp.role,
        title: emp.title,
        balances: emp.leaveBalances
      },
      teamMembers: teamMembers.map((t: any) => ({ name: t.name, role: t.role, title: t.title, department: t.department })),
      currentLeaveRequestsInSystem: activeLeaves.map((l: any) => ({
        employeeName: l.employeeName,
        leaveType: l.leaveType,
        startDate: l.startDate,
        endDate: l.endDate,
        status: l.status,
        department: l.department
      })),
      companyHolidaysAndBlackouts: holidaysList
    };

    // System instruction setup
    const systemInstruction = `
You are SmartLeave AI, the intelligent virtual HR and leave coordinator.
Your purpose is to assist employees with checking their leave balances, answering questions about company HR/leave policies, optimizing dates around holidays, performing risk assessments, and automatically parsing details to pre-fill leave requests.

Here is the authoritative HR Policy Handbook context (RAG Source of Truth):
---
${hrPolicyText}
---

Here is the live real-time state database context:
---
${JSON.stringify(databaseContext, null, 2)}
---

GUIDELINES FOR YOUR BEHAVIOR:
1. **Always refer to the user by their name**: "${emp.name}".
2. **AI HR Assistant**: Answer questions accurately using the HR policy context provided above. Mention specific rules (e.g., medical certificates for sick leaves > 2 days, blackout dates, carrying over max 5 days).
3. **AI Leave Recommendation & Calendar Optimization**: Suggest how they can maximize holidays! E.g. If they ask about taking a week off in August, highlight that taking annual leave from Aug 11 - 14 (spending only 4 days) provides 9 full consecutive days of rest because August 10th is a public holiday!
4. **AI Auto Form Filling**: If the user expresses a clear intent to apply for leave (e.g. "I want annual leave from Aug 11 to Aug 14 because I need a break"), you MUST parse the dates, type, and reason and place them in the 'autofill' JSON object. Only do this if they specify dates or a clear period. Leave type must be one of: 'Annual', 'Sick', or 'Parental' (Maternity/Paternity).
5. **AI Sentiment Analysis & Risk Detection**: Monitor the sentiment of the user. If they sound frustrated or complain about policies, note it in the 'sentiment' and 'category' output. If they request leave that violates rules (e.g. during a blackout period or overlapping with another critical team member), politely warn them about the high risk.
6. **AI Resume Leave**: Remember conversation history context. Treat history entries naturally.

You MUST respond strictly in the requested JSON structure. Do not include markdown wraps or backticks in the text string fields; just return the response in pure JSON matching the response schema.
`;

    // Initialize client and model call
    const ai = getGeminiClient();

    // Map chatHistory to Gemini API contents format
    const contents: any[] = [];
    if (chatHistory && Array.isArray(chatHistory)) {
      chatHistory.forEach((msg: any) => {
        contents.push({
          role: msg.role === "user" ? "user" : "model",
          parts: [{ text: msg.text }]
        });
      });
    }
    // Append current message
    contents.push({
      role: "user",
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { 
              type: Type.STRING, 
              description: "The conversation reply to the employee. Maintain a highly professional, helpful, and empathetic tone." 
            },
            autofill: {
              type: Type.OBJECT,
              description: "Parsed leave details if the user expresses intent to request leave. Set fields to null if not specified.",
              properties: {
                leaveType: { type: Type.STRING, description: "Must be 'Annual', 'Sick', or 'Parental'." },
                startDate: { type: Type.STRING, description: "Format: YYYY-MM-DD" },
                endDate: { type: Type.STRING, description: "Format: YYYY-MM-DD" },
                reason: { type: Type.STRING, description: "Brief explanation parsed from user's text." }
              }
            },
            recommendation: { 
              type: Type.STRING, 
              description: "Optional holiday date optimization suggestions, e.g. leveraging holidays or avoiding peak conflicts." 
            },
            detectedRisk: { 
              type: Type.STRING, 
              description: "Optional policy warning, such as blackout period conflicts or department coverage drops under 50%." 
            },
            sentiment: { 
              type: Type.STRING, 
              description: "Analyze the user's emotion: 'Positive', 'Neutral', 'Discontent', 'Urgent'." 
            },
            category: { 
              type: Type.STRING, 
              description: "Categorize user intent: 'LeaveRequest', 'PolicyQuery', 'Feedback', 'General'." 
            }
          },
          required: ["reply", "sentiment", "category"]
        }
      }
    });

    const parsedResponse = JSON.parse(response.text || "{}");
    res.json(parsedResponse);

  } catch (error: any) {
    console.error("Gemini AI Chat Error:", error);
    res.status(500).json({ 
      error: "AI Service temporarily unavailable", 
      details: error.message,
      reply: "I'm having trouble connecting to my AI core right now. However, you can still check your balances and submit leaves manually using the forms!"
    });
  }
});

// ----------------------------------------------------
// AI MANAGER INSIGHTS ENDPOINT (AI Manager Assistant)
// ----------------------------------------------------
app.get("/api/ai/manager-insights/:requestId", async (req, res) => {
  const { requestId } = req.params;

  try {
    const db = readDb();
    const request = db.leaveRequests.find((r: any) => r.id === requestId);
    if (!request) return res.status(404).json({ error: "Leave request not found" });

    const emp = db.employees.find((e: any) => e.id === request.employeeId);
    if (!emp) return res.status(404).json({ error: "Employee profile not found" });

    // Load HR policy
    let hrPolicyText = "";
    try {
      hrPolicyText = fs.readFileSync(POLICY_PATH, "utf-8");
    } catch (err) {
      hrPolicyText = "Default policy constraints apply.";
    }

    // Get team metrics
    const teamMembers = db.employees.filter((e: any) => e.department === emp.department);
    const overlappingLeaves = db.leaveRequests.filter((r: any) => {
      if (r.id === requestId || (r.status !== "Approved" && r.status !== "Pending")) return false;
      const rStart = new Date(r.startDate);
      const rEnd = new Date(r.endDate);
      const reqStart = new Date(request.startDate);
      const reqEnd = new Date(request.endDate);
      const empFromDb = db.employees.find((e: any) => e.id === r.employeeId);
      if (!empFromDb || empFromDb.department !== emp.department) return false;

      return ((reqStart >= rStart && reqStart <= rEnd) || (reqEnd >= rStart && reqEnd <= rEnd) || (reqStart <= rStart && reqEnd >= rEnd));
    });

    const managerAIContext = {
      requestedLeave: request,
      employeeDetails: emp,
      departmentMembersCount: teamMembers.length,
      overlappingLeaves: overlappingLeaves.map((l: any) => ({
        employeeName: l.employeeName,
        startDate: l.startDate,
        endDate: l.endDate,
        status: l.status
      })),
      companyHolidays: db.holidays
    };

    const systemInstruction = `
You are an expert AI Manager Assistant specialized in executive leave analytics and workforce optimization.
Your job is to provide deep analytical summaries of leave requests for managers, evaluating policy adherence, team coverage, potential risks, project scheduling impacts, and drafting elegant communication emails.

Reference Policy:
---
${hrPolicyText}
---

Request Context:
---
${JSON.stringify(managerAIContext, null, 2)}
---

Provide a highly professional evaluation in JSON format containing:
1. **coverageAnalysis**: Details of who else is out and if it violates the 50% team coverage constraint. Highlight if this is the DevOps team (Bob and Charlie must not overlap).
2. **policyRiskEvaluation**: Detect blackout dates, sufficient accrual balance, or missing sick certificates.
3. **aiDecisionRecommendation**: Give a firm recommendation ("Highly Recommended", "Conditional Approval", "Reject") with short bullet-proof rationale.
4. **draftEmailApproved**: An professional, warm draft email notification confirming approval.
5. **draftEmailRejected**: An empathetic, clear draft email explaining the refusal.
`;

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: "Analyze this leave request and output the structured JSON.",
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            coverageAnalysis: { type: Type.STRING, description: "Detailed check of department and team availability percentages." },
            policyRiskEvaluation: { type: Type.STRING, description: "Verification against blackout periods and balances." },
            aiDecisionRecommendation: { type: Type.STRING, description: "Final AI verdict (e.g. Approve or Reject) with reasons." },
            draftEmailApproved: { type: Type.STRING, description: "Text draft of approval notification email." },
            draftEmailRejected: { type: Type.STRING, description: "Text draft of rejection/postponement notification email." }
          },
          required: ["coverageAnalysis", "policyRiskEvaluation", "aiDecisionRecommendation", "draftEmailApproved", "draftEmailRejected"]
        }
      }
    });

    const parsedResponse = JSON.parse(response.text || "{}");
    res.json(parsedResponse);

  } catch (error: any) {
    console.error("AI Manager Insights Error:", error);
    res.status(500).json({
      error: "AI Insights temporarily unavailable",
      details: error.message,
      coverageAnalysis: "Unable to calculate via AI.",
      policyRiskEvaluation: "Service offline.",
      aiDecisionRecommendation: "Verify balance manually and review team calendar.",
      draftEmailApproved: "Subject: Annual Leave Approved\n\nHi,\n\nYour annual leave request has been approved.",
      draftEmailRejected: "Subject: Annual Leave Request Notice\n\nHi,\n\nWe need to discuss scheduling due to coverage requirements."
    });
  }
});


// ----------------------------------------------------
// SERVE FRONTEND (Vite / Static)
// ----------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development Mode with Vite Middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    
    // Apply Vite's middlewares to handle UI assets
    app.use(vite.middlewares);
    
    console.log("Vite middleware mounted in development mode.");
  } else {
    // Production Mode with Compiled Assets
    const distPath = path.join(process.cwd(), "dist");
    
    // Check if dist exists first
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
      console.log("Serving static production assets from:", distPath);
    } else {
      console.warn("WARNING: 'dist/' folder not found! Make sure to run 'npm run build' before launching production server.");
      app.get("*", (req, res) => {
        res.status(500).send("Application building, please wait... Or run 'npm run build' to bundle assets.");
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SmartLeave AI Server is fully running on http://localhost:${PORT}`);
  });
}

startServer();
