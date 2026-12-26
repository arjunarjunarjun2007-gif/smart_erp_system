import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, X, Trash2, Sparkles, User } from 'lucide-react';
import { chatbotAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ROLE_CONFIG = {
  student: {
    subtitle: 'Live Authenticated Student Intelligence',
    placeholder: 'Ask about attendance, marks, study tips, placements...',
    prompts: [
      'Explain my academic performance and attendance',
      'Give me personalized study suggestions',
      'What is my attendance?',
      'What placement drives are available?',
    ],
  },
  hod: {
    subtitle: 'Departmental AI Analytics & Insights',
    placeholder: 'Ask about dept CGPA, attendance risks, fees, placements...',
    prompts: [
      'Generate department performance summary',
      'Show department low attendance insights',
      'How is department placement performance?',
      'What is department pending fee status?',
    ],
  },
  class_incharge: {
    subtitle: 'Class Advisor AI Performance & Attendance Copilot',
    placeholder: 'Ask about your class attendance, marks, top students...',
    prompts: [
      'Generate class performance summary',
      'Show attendance insights for my class',
      'Which students have low attendance?',
    ],
  },
  placement_officer: {
    subtitle: 'AI Placement Prep, Resume & Aptitude Assistant',
    placeholder: 'Ask for resume tips, interview prep, aptitude plan, skills...',
    prompts: [
      'Give me AI resume guidance guidelines for students',
      'How should students prepare for technical and HR interviews?',
      'Provide an aptitude preparation plan',
      'What skill development roadmap is recommended?',
    ],
  },
  faculty: {
    subtitle: 'Faculty Academic & Attendance Insights',
    placeholder: 'Ask about cohort performance and attendance...',
    prompts: ['Show academic and attendance overview'],
  },
  admin: {
    subtitle: 'College-Wide Admin ERP AI Intelligence',
    placeholder: 'Ask about attendance analysis, CGPA tiers, placement stats...',
    prompts: [
      'Analyze department-wise student attendance',
      'Show department-wise CGPA analysis',
      'Summarize department-wise placement statistics',
      'Give campus executive overview',
    ],
  },
};

const AIChatbotWidget = () => {
  const { user } = useAuth();
  const roleCfg = ROLE_CONFIG[user?.role];
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestedActions, setSuggestedActions] = useState(roleCfg?.prompts || []);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    setSuggestedActions(ROLE_CONFIG[user?.role]?.prompts || []);
    setMessages([]);
  }, [user?.role]);

  useEffect(() => {
    if (isOpen && user && roleCfg) {
      fetchHistory();
    }
  }, [isOpen, user?.role]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const fetchHistory = async () => {
    try {
      const res = await chatbotAPI.getHistory();
      if (res.data.success && res.data.data.length > 0) {
        setMessages(res.data.data);
      } else {
        setMessages([
          {
            sender: 'ai',
            text: `👋 Hello **${user?.name || 'User'}**! I am your **EduSmart AI Assistant**.\n\n${roleCfg?.subtitle || 'Authorized Academic Insights'}\n\nSelect a quick prompt below or type your question.`,
            createdAt: new Date(),
          },
        ]);
      }
    } catch (err) {
      console.error('Failed to load chat history:', err);
    }
  };

  const handleSend = async (textToSend) => {
    const text = textToSend || input;
    if (!text.trim() || loading) return;

    const userMsg = { sender: 'user', text, createdAt: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await chatbotAPI.sendMessage(text);
      if (res.data.success) {
        const aiMsg = res.data.message;
        setMessages((prev) => [...prev, aiMsg]);
        if (aiMsg.suggestedActions && aiMsg.suggestedActions.length > 0) {
          setSuggestedActions(aiMsg.suggestedActions.map((s) => s.query || s.label));
        }
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: '⚠️ Sorry, I encountered an issue retrieving your authorized analytics. Please try again.',
          createdAt: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    if (window.confirm('Clear your AI chat history?')) {
      try {
        await chatbotAPI.clearHistory();
        setMessages([]);
        fetchHistory();
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (!user || !roleCfg) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50">
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3.5 bg-gradient-to-r from-brand-600 to-indigo-600 text-white rounded-full shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-200 group border border-white/20"
        >
          <div className="relative">
            <Bot className="w-6 h-6" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 border-2 border-brand-600 rounded-full animate-pulse"></span>
          </div>
          <span className="font-semibold text-sm tracking-wide hidden sm:inline">Ask AI Assistant</span>
        </button>
      )}

      {isOpen && (
        <div className="w-[92vw] sm:w-[420px] h-[580px] max-h-[85vh] bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col overflow-hidden animate-scale-up">
          <div className="bg-gradient-to-r from-brand-600 via-brand-700 to-indigo-700 p-4 text-white flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/15 backdrop-blur-md rounded-2xl border border-white/20">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="font-bold text-sm flex items-center gap-1.5">
                  EduSmart AI Assistant
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                </h4>
                <p className="text-[11px] text-brand-100">{roleCfg.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleClear}
                title="Clear Chat History"
                className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/60 text-xs sm:text-sm">
            {messages.map((msg, idx) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={idx}
                  className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isUser
                        ? 'bg-brand-600 text-white'
                        : 'bg-gradient-to-br from-indigo-500 to-brand-600 text-white'
                    }`}
                  >
                    {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                  </div>
                  <div
                    className={`max-w-[82%] p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-brand-600 text-white rounded-tr-none shadow-sm'
                        : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none shadow-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-2 text-slate-400 text-xs py-2 px-1">
                <div className="w-2 h-2 bg-brand-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-brand-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                <div className="w-2 h-2 bg-brand-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                <span>Analyzing authorized ERP data...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="px-3 py-2 bg-white border-t border-slate-100 overflow-x-auto flex gap-1.5 no-scrollbar shrink-0">
            {suggestedActions.slice(0, 4).map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(prompt)}
                className="whitespace-nowrap px-2.5 py-1 bg-slate-100 hover:bg-brand-50 hover:text-brand-600 text-slate-600 rounded-full text-[11px] font-medium transition-colors shrink-0"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white border-t border-slate-100 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={roleCfg.placeholder}
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="p-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-2xl transition-all shadow-sm shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default AIChatbotWidget;
