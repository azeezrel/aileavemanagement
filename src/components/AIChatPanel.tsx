import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, Sparkles, AlertCircle, Calendar, RefreshCw, CheckCircle2, User, HelpCircle, ArrowRight } from "lucide-react";
import { Employee, ChatMessage, LeaveType } from "../types";

interface AIChatPanelProps {
  currentUser: Employee;
  onAutofillLeave: (leaveData: { leaveType: LeaveType; startDate: string; endDate: string; reason: string }) => void;
}

export default function AIChatPanel({ currentUser, onAutofillLeave }: AIChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      text: `Hello ${currentUser.name}! I am your SmartLeave AI HR Assistant. 

How can I help you today? You can:
1. **Check policies**: *"Can I take paternity leave?"* or *"Do I need a doctor's note for sick leave?"*
2. **Optimize dates**: *"Recommend a good time for a 1-week vacation in August."*
3. **Draft a request**: *"I'd like to take annual leave from July 20 to July 24."*

I can automatically check your balance, search policies, and fill out forms for you!`,
      timestamp: new Date().toISOString()
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Handle template queries
  const handleTemplateClick = (text: string) => {
    if (loading) return;
    setInput(text);
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsgText = input;
    setInput("");

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: "user",
      text: userMsgText,
      timestamp: new Date().toISOString()
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      // Map to Express-friendly chat history format
      const chatHistory = messages.map(m => ({
        role: m.role,
        text: m.text
      }));

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser.id,
          message: userMsgText,
          chatHistory: chatHistory.slice(-8) // Send last 8 messages for context
        })
      });

      if (!res.ok) {
        throw new Error("Failed to contact AI API");
      }

      const data = await res.json();

      const aiMessage: ChatMessage = {
        id: `msg-${Date.now()}-m`,
        role: "model",
        text: data.reply || "I couldn't generate a reply.",
        timestamp: new Date().toISOString(),
        autofill: data.autofill && Object.keys(data.autofill).length > 0 && data.autofill.startDate ? data.autofill : null,
        recommendation: data.recommendation,
        detectedRisk: data.detectedRisk,
        sentiment: data.sentiment,
        category: data.category
      };

      setMessages((prev) => [...prev, aiMessage]);

    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-err`,
          role: "model",
          text: "Sorry, I am having a connection issue with my AI brain. You can still use the manual forms in the leave dashboard! Details: " + err.message,
          timestamp: new Date().toISOString()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="ai-chat-panel-container" className="flex flex-col h-[650px] bg-zinc-900/40 border border-white/5 rounded-2xl overflow-hidden shadow-2xl relative">
      {/* Header */}
      <div className="bg-[#0a0a0a] px-6 py-4 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600/15 p-2 rounded-xl border border-blue-500/30 text-blue-400">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold text-white flex items-center gap-1.5">
              SmartLeave AI <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-mono border border-blue-500/30">agent</span>
            </h3>
            <p className="text-xs text-zinc-500">HR Policies, Auto-Form Fill, Optimization</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-blue-400 bg-blue-600/15 px-2.5 py-1 rounded-full border border-blue-500/30">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping"></span>
          <span>Online</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-b from-zinc-900/10 to-[#050505]">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role !== "user" && (
              <div className="w-8 h-8 rounded-full bg-blue-600/15 text-blue-400 border border-blue-500/30 flex items-center justify-center font-bold text-xs shrink-0 self-start">
                AI
              </div>
            )}
            
            <div className="max-w-[85%] space-y-2">
              <div
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-zinc-800/80 text-white border border-white/10 rounded-tr-none"
                    : "bg-black/40 text-zinc-300 border border-white/5 rounded-tl-none"
                }`}
              >
                {/* Process bold lines and clean rendering */}
                <div className="whitespace-pre-wrap">
                  {msg.text.split("\n").map((line, i) => {
                    // Render simple bold tags
                    if (line.trim().startsWith("**") || line.includes("**")) {
                      const parts = line.split("**");
                      return (
                        <p key={i} className="mb-1">
                          {parts.map((p, idx) => idx % 2 === 1 ? <strong key={idx} className="text-blue-400 font-semibold">{p}</strong> : p)}
                        </p>
                      );
                    }
                    return <p key={i} className={line.trim() === "" ? "h-2" : "mb-1"}>{line}</p>;
                  })}
                </div>

                {/* Meta-tags for AI insights */}
                {msg.role === "model" && (msg.sentiment || msg.category) && (
                  <div className="mt-3 pt-2.5 border-t border-white/5 flex flex-wrap gap-2 text-[10px] font-mono text-zinc-500">
                    {msg.sentiment && (
                      <span className="bg-zinc-900/60 px-2 py-0.5 rounded border border-white/5">
                        Sentiment: <span className="text-blue-400">{msg.sentiment}</span>
                      </span>
                    )}
                    {msg.category && (
                      <span className="bg-zinc-900/60 px-2 py-0.5 rounded border border-white/5">
                        Intent: <span className="text-blue-400">{msg.category}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* SPECIAL AI FEATURES RENDERING */}
              {msg.role === "model" && (msg.detectedRisk || msg.recommendation || msg.autofill) && (
                <div className="space-y-2">
                  {/* Risk Alert */}
                  {msg.detectedRisk && (
                    <div className="bg-amber-950/20 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-200 flex gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-amber-400 font-medium">Policy Check:</strong> {msg.detectedRisk}
                      </div>
                    </div>
                  )}

                  {/* Recommendation */}
                  {msg.recommendation && (
                    <div className="bg-blue-950/30 border border-blue-500/20 rounded-xl p-3 text-xs text-blue-200 flex gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-blue-400 font-medium">AI Calendar Optimizer:</strong> {msg.recommendation}
                      </div>
                    </div>
                  )}

                  {/* Autofill Trigger */}
                  {msg.autofill && (
                    <div className="bg-[#0a0a0a] border border-blue-500/30 rounded-xl p-4 shadow-md space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-blue-400 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 animate-pulse" /> Leave Request Detected!
                        </span>
                        <span className="text-[10px] font-mono bg-white/5 text-zinc-400 border border-white/10 px-2 py-0.5 rounded">
                          Autofill Ready
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                        <div>
                          <span className="text-zinc-500 block text-[10px] uppercase font-mono">Type</span>
                          <span className="text-zinc-200 font-medium">{msg.autofill.leaveType || "Annual"}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 block text-[10px] uppercase font-mono">Reason</span>
                          <span className="text-zinc-200 font-medium truncate max-w-[120px] block" title={msg.autofill.reason}>
                            {msg.autofill.reason || "Vacation"}
                          </span>
                        </div>
                        <div className="mt-1">
                          <span className="text-zinc-500 block text-[10px] uppercase font-mono">Start Date</span>
                          <span className="text-blue-400 font-mono font-medium">{msg.autofill.startDate}</span>
                        </div>
                        <div className="mt-1">
                          <span className="text-zinc-500 block text-[10px] uppercase font-mono">End Date</span>
                          <span className="text-blue-400 font-mono font-medium">{msg.autofill.endDate}</span>
                        </div>
                      </div>

                      <button
                        id="apply-autofill-btn"
                        onClick={() => {
                          if (msg.autofill && msg.autofill.startDate && msg.autofill.endDate) {
                            onAutofillLeave({
                              leaveType: (msg.autofill.leaveType as LeaveType) || "Annual",
                              startDate: msg.autofill.startDate,
                              endDate: msg.autofill.endDate,
                              reason: msg.autofill.reason || "As discussed with SmartLeave AI."
                            });
                          }
                        }}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition duration-150 shadow-lg"
                      >
                        Apply Draft to Leave Form
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {msg.role === "user" && (
              <div className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-300 border border-white/5 flex items-center justify-center shrink-0 self-start">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-full bg-blue-600/15 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 animate-spin text-blue-400" />
            </div>
            <div className="bg-black/40 text-zinc-500 border border-white/5 rounded-2xl rounded-tl-none px-4 py-3 text-sm flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
              <span>Thinking and searching HR policies...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Template Prompts */}
      <div className="bg-[#0a0a0a] px-4 py-2 border-t border-white/5 flex gap-2 overflow-x-auto select-none no-scrollbar">
        <button
          onClick={() => handleTemplateClick("Do I need a doctor's note for 3 days of sick leave?")}
          className="text-[11px] text-zinc-400 hover:text-blue-400 hover:border-blue-500/30 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg px-3 py-1.5 whitespace-nowrap shrink-0 transition"
        >
          Sick leave policy?
        </button>
        <button
          onClick={() => handleTemplateClick("How many days of annual leave do I have remaining?")}
          className="text-[11px] text-zinc-400 hover:text-blue-400 hover:border-blue-500/30 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg px-3 py-1.5 whitespace-nowrap shrink-0 transition"
        >
          Check my balance
        </button>
        <button
          onClick={() => handleTemplateClick("Recommend 1 week vacation dates in August to maximize holidays")}
          className="text-[11px] text-zinc-400 hover:text-blue-400 hover:border-blue-500/30 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg px-3 py-1.5 whitespace-nowrap shrink-0 transition"
        >
          Maximize August break
        </button>
        <button
          onClick={() => handleTemplateClick("I want annual leave from Sept 26 to Sept 29 because of family")}
          className="text-[11px] text-zinc-400 hover:text-blue-400 hover:border-blue-500/30 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg px-3 py-1.5 whitespace-nowrap shrink-0 transition"
        >
          Test blackout warning
        </button>
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="bg-[#0a0a0a] p-4 border-t border-white/10 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Type a message (e.g. "Draft annual leave from Aug 11-14")...`}
          className="flex-1 bg-white/5 text-[#E0E0E0] placeholder-zinc-500 text-sm border border-white/10 focus:border-blue-500/50 rounded-xl px-4 py-2.5 outline-none transition"
          disabled={loading}
        />
        <button
          id="send-chat-btn"
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 text-white disabled:text-zinc-500 p-2.5 rounded-xl transition font-medium"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
