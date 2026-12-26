import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Bot, Send, Sparkles, User, Trash2, Lightbulb } from 'lucide-react';
import { chatbotAPI } from '../../services/api';

const ROLE_TITLES = {
  student: {
    title: 'EduSmart AI Academic Advisor',
    subtitle: 'Authenticated Student Context Q&A Engine & Study Companion',
    placeholder: "Ask a question (e.g. 'Explain my academic performance and attendance')...",
  },
  hod: {
    title: 'Department AI Academic Assistant',
    subtitle: 'Department Performance Summaries, CGPA & Attendance Insights',
    placeholder: 'Ask about department performance, CGPA, arrears, attendance risks, or fees...',
  },
  class_incharge: {
    title: 'Class Advisor AI Assistant',
    subtitle: 'Assigned Class Academic Performance & Attendance Insights',
    placeholder: 'Ask about class performance summaries, low attendance students, or marks...',
  },
  placement_officer: {
    title: 'AI Placement & Career Preparation Assistant',
    subtitle: 'Resume Guidance, Interview Prep, Aptitude Strategy & Cohort Analytics',
    placeholder: 'Ask for resume tips, interview prep, aptitude plan, or placement cohort insights...',
  },
  faculty: {
    title: 'Faculty AI Academic Assistant',
    subtitle: 'Course & Cohort Performance Insights',
    placeholder: 'Ask about your class performance or attendance overview...',
  },
  admin: {
    title: 'Admin ERP AI Assistant',
    subtitle: 'Institutional Attendance Analysis, CGPA Benchmarking & Placement Summaries',
    placeholder: 'Ask about college attendance, dept-wise CGPA, or placement summaries...',
  },
};

const StudentAIChat = () => {
  const { user } = useAuth();
  const cfg = ROLE_TITLES[user?.role] || ROLE_TITLES.student;
  const [messages, setMessages] = useState([]);
  const [insights, setInsights] = useState(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const loadData = async () => {
    try {
      const [hRes, iRes] = await Promise.all([
        chatbotAPI.getHistory(),
        chatbotAPI.getInsights().catch(() => ({ data: { success: false } })),
      ]);

      const ins = iRes.data?.success ? iRes.data.data : null;
      if (ins) setInsights(ins);

      if (hRes.data.success && hRes.data.data.length > 0) {
        setMessages(hRes.data.data);
      } else {
        setMessages([
          {
            sender: 'ai',
            text: `👋 Hello **${user?.name || 'User'}**!\n\n${ins?.summary || cfg.subtitle}\n\nClick a suggested prompt below or ask any question within your authorized scope.`,
            createdAt: new Date(),
          },
        ]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.role]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (customPrompt) => {
    const text = customPrompt || input;
    if (!text.trim() || loading) return;

    const userMsg = { sender: 'user', text, createdAt: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await chatbotAPI.sendMessage(text);
      if (res.data.success) {
        setMessages((prev) => [...prev, res.data.message]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: 'ai', text: '⚠️ Unable to process query. Please try again.', createdAt: new Date() },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    if (window.confirm('Clear your AI conversational record?')) {
      try {
        await chatbotAPI.clearHistory();
        setMessages([]);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const prompts = insights?.suggestedPrompts?.length
    ? insights.suggestedPrompts
    : [
        'Explain my academic performance and attendance',
        'Give me study suggestions',
        'What placement drives are available?',
      ];

  return (
    <div className="max-w-5xl mx-auto space-y-4 animate-fade-in flex flex-col h-[calc(100vh-140px)]">
      {/* Header */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-brand-600 to-indigo-600 text-white rounded-2xl shadow-md">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-extrabold text-slate-900 text-lg flex items-center gap-1.5">
              {cfg.title}
              <Sparkles className="w-4 h-4 text-amber-400 fill-amber-400" />
            </h1>
            <p className="text-xs text-slate-500">
              {insights?.scopeLabel ? `${insights.scopeLabel} — ` : ''}{cfg.subtitle}
            </p>
          </div>
        </div>

        <button
          onClick={handleClear}
          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-xl transition-colors"
          title="Clear History"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      {/* Authorized Automated Insights Strip */}
      {insights?.insights?.length > 0 && (
        <div className="bg-gradient-to-r from-indigo-50 via-brand-50 to-white rounded-2xl p-3.5 border border-indigo-100 shrink-0">
          <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-800 mb-1.5">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            Live AI Summary & Key Insights ({insights.scopeLabel})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-slate-700">
            {insights.insights.slice(0, 4).map((item, idx) => (
              <div key={idx} className="bg-white/80 rounded-xl px-3 py-1.5 border border-indigo-100/70">
                {item}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Messages Canvas */}
      <div className="flex-1 bg-white rounded-3xl border border-slate-100 shadow-sm p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
        {messages.map((msg, idx) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={idx}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isUser ? 'bg-brand-600 text-white' : 'bg-gradient-to-tr from-indigo-600 to-brand-600 text-white'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[85%] p-4 rounded-3xl whitespace-pre-wrap leading-relaxed ${
                  isUser
                    ? 'bg-brand-600 text-white rounded-tr-none shadow-sm'
                    : 'bg-slate-50 text-slate-800 border border-slate-100 rounded-tl-none'
                }`}
              >
                {msg.text}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-slate-400 text-xs py-2">
            <div className="w-2 h-2 bg-brand-500 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-brand-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
            <div className="w-2 h-2 bg-brand-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
            <span>Analyzing authorized ERP records...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar shrink-0">
        {prompts.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(p)}
            className="whitespace-nowrap px-3 py-1.5 bg-white hover:bg-brand-50 text-slate-600 hover:text-brand-600 border border-slate-200 rounded-full text-xs font-semibold shadow-2xs transition-colors shrink-0"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input Area */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="bg-white rounded-2xl p-2 border border-slate-200 shadow-sm flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={cfg.placeholder}
          className="flex-1 px-4 py-2 bg-transparent text-sm focus:outline-none placeholder:text-slate-400"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="p-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-xl shadow-md transition-all shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

export default StudentAIChat;
