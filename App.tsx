
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Terminal, BrainCircuit, Activity, Settings, Play, Cpu, Layers, 
  ChevronRight, Database, MessageSquare, Send, Volume2, Globe, Sparkles, TrendingUp, ExternalLink,
  Copy, Check, Download, Share2, AlertCircle, ArrowUpCircle, ArrowDownCircle, MinusCircle, VolumeX
} from 'lucide-react';
import { ExecutionState, LifecycleStage, Task, ChatMessage } from './types';
import { Admin } from './framework/core/Admin';
import { llmChatWithThinking, llmSpeak } from './framework/llm/geminiAdapter';

const ParamItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between text-[11px]">
    <span className="text-slate-500 font-medium uppercase tracking-tighter">{label}</span>
    <span className="text-emerald-400 font-mono font-bold">{value}</span>
  </div>
);

const StatCard: React.FC<{ title: string; value: string; icon: React.ReactNode; loading?: boolean }> = ({ title, value, icon, loading }) => (
  <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl flex items-center gap-4 backdrop-blur-sm transition-all hover:bg-slate-900/80 hover:border-slate-700">
    <div className="p-2 bg-slate-950 rounded-lg border border-slate-800 shadow-inner">{icon}</div>
    <div className="overflow-hidden">
      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">{title}</p>
      <p className={`text-sm font-semibold truncate ${loading ? 'animate-pulse text-emerald-500' : 'text-slate-200'}`}>{value}</p>
    </div>
  </div>
);

const TaskCard: React.FC<{ task: Task }> = ({ task }) => {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // ฟังก์ชันช่วยระบุประเภทสัญญาณจากข้อความ
  const getSignalInfo = (text: string = "") => {
    if (text.includes("ซื้อ") || text.toLowerCase().includes("buy")) return { label: "ซื้อ (BUY)", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/30", icon: <ArrowUpCircle size={14} /> };
    if (text.includes("ขาย") || text.toLowerCase().includes("sell")) return { label: "ขาย (SELL)", color: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/30", icon: <ArrowDownCircle size={14} /> };
    if (text.includes("ถือ") || text.toLowerCase().includes("hold")) return { label: "ถือ (HOLD)", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30", icon: <MinusCircle size={14} /> };
    return null;
  };

  const signal = task.status === 'completed' ? getSignalInfo(task.output || "") || getSignalInfo(task.title) : null;

  const handleCopy = () => {
    const summary = `ภารกิจ: ${task.title}\nคำอธิบาย: ${task.description}\nผลลัพธ์: ${task.output || 'ไม่มีข้อมูล'}`;
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const summary = `ภารกิจ: ${task.title}\nคำอธิบาย: ${task.description}\nผลลัพธ์: ${task.output || 'ไม่มีข้อมูล'}`;
    const blob = new Blob([summary], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `investment-signal-${task.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSpeak = async () => {
    if (!task.output || isSpeaking) return;
    setIsSpeaking(true);
    try {
      const textToSpeak = `สรุปผลภารกิจ ${task.title}. ${task.output}`;
      await llmSpeak(textToSpeak);
    } catch (e) {
      console.error(e);
    } finally {
      // We set a timeout because llmSpeak doesn't return a "finished playing" promise easily without more complex plumbing
      setTimeout(() => setIsSpeaking(false), 3000);
    }
  };

  return (
    <div className={`p-4 rounded-xl border transition-all duration-300 ${task.status === 'completed' ? 'border-slate-700 bg-slate-900/40' : task.status === 'running' ? 'border-blue-500/30 bg-blue-500/5 ring-1 ring-blue-500/20' : 'border-slate-800 bg-slate-950/30'}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-xs font-bold text-white uppercase tracking-tight line-clamp-1">{task.title}</h3>
          {signal && (
            <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded ${signal.bg} ${signal.border} border ${signal.color} text-[10px] font-black`}>
              {signal.icon}
              {signal.label}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button 
            onClick={handleSpeak} 
            disabled={!task.output || isSpeaking}
            title="อ่านออกเสียง"
            className={`p-1.5 hover:bg-slate-800 rounded-lg transition-colors ${isSpeaking ? 'text-emerald-400 animate-pulse' : 'text-slate-500 hover:text-emerald-400'}`}
          >
            <Volume2 size={14} />
          </button>
          <button onClick={handleCopy} title="คัดลอกสรุป" className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-emerald-400 transition-colors">
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
          <button onClick={handleDownload} title="ดาวน์โหลด" className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-blue-400 transition-colors">
            <Download size={14} />
          </button>
        </div>
      </div>
      
      <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">{task.description}</p>
      
      {task.output && (
        <div className="mt-2 p-3 bg-slate-950/80 rounded-lg border border-slate-800 shadow-inner">
          <div className="text-[11px] text-slate-200 leading-relaxed whitespace-pre-wrap">
            {task.output}
          </div>
        </div>
      )}

      {task.sources && task.sources.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 pt-2 border-t border-slate-800/50">
          {task.sources.map((s, i) => (
            <a key={i} href={s.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[9px] text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/5 px-2 py-1 rounded border border-transparent hover:border-emerald-500/20 transition-all">
              <Globe size={10} /> {s.title}
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

const App: React.FC = () => {
  const [state, setState] = useState<ExecutionState>({
    goal: '',
    currentStage: LifecycleStage.RECEIVE_GOAL,
    tasks: [],
    logs: [],
    memory: [],
    isProcessing: false,
  });

  const [inputGoal, setInputGoal] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const updateState = useCallback((updates: Partial<ExecutionState>) => {
    setState(prev => {
      const newLogs = updates.logs ? [...prev.logs, ...updates.logs] : prev.logs;
      return { ...prev, ...updates, logs: newLogs };
    });
  }, []);

  const adminRef = useRef(new Admin(updateState));

  const handleStart = async () => {
    if (!inputGoal.trim()) return;
    await adminRef.current.run(inputGoal);
  };

  const handleAutopilot = async () => {
    await adminRef.current.autoPilot();
  };

  const handleSendChat = async () => {
    if (!chatInput.trim() || isChatting) return;
    const userMsg: ChatMessage = { role: 'user', text: chatInput, timestamp: Date.now() };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsChatting(true);

    try {
      const thinkingMsg: ChatMessage = { role: 'model', text: '...', timestamp: Date.now(), isThinking: true };
      setChatMessages(prev => [...prev, thinkingMsg]);
      
      const response = await llmChatWithThinking(chatInput);
      
      setChatMessages(prev => {
        const filtered = prev.filter(m => !m.isThinking);
        return [...filtered, { role: 'model', text: response, timestamp: Date.now() }];
      });
    } catch (e) {
      console.error(e);
    } finally {
      setIsChatting(false);
    }
  };

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.logs]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col lg:flex-row p-4 gap-4 selection:bg-emerald-500/30 selection:text-emerald-200">
      <aside className="w-full lg:w-80 flex flex-col gap-4">
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-5 -mr-4 -mt-4 group-hover:opacity-10 transition-opacity">
            <TrendingUp size={120} />
          </div>
          <div className="flex items-center gap-3 mb-8 relative z-10">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
              <BrainCircuit size={28} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white leading-tight tracking-tighter text-emerald-500 drop-shadow-sm">OpenAGI-FIN</h1>
              <p className="text-[10px] text-slate-400 font-bold tracking-[0.2em] uppercase opacity-70">ระบบอัจฉริยะอัตโนมัติ</p>
            </div>
          </div>

          <div className="space-y-4 relative z-10">
            <button
              onClick={handleAutopilot}
              disabled={state.isProcessing}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 font-bold py-3.5 rounded-xl flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/20 group overflow-hidden relative"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
              <Sparkles size={18} className="group-hover:rotate-12 transition-transform" />
              <span className="tracking-tight">ระบบฟันธงหุ้นวันนี้</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px bg-slate-800 flex-1"></div>
              <span className="text-[9px] text-slate-600 font-black tracking-widest uppercase">เลือกวิเคราะห์เอง</span>
              <div className="h-px bg-slate-800 flex-1"></div>
            </div>

            <div className="relative group">
              <textarea
                value={state.goal || inputGoal}
                onChange={(e) => setInputGoal(e.target.value)}
                placeholder="เช่น: วิเคราะห์หุ้น NVIDIA วันนี้ควรซื้อไหม?"
                disabled={state.isProcessing}
                className="w-full h-28 bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-xs focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/50 outline-none transition-all resize-none placeholder:text-slate-700 leading-relaxed font-medium"
              />
              <div className="absolute bottom-2 right-2 opacity-10 group-focus-within:opacity-30 transition-opacity">
                <Settings size={14} />
              </div>
            </div>
            
            <button
              onClick={handleStart}
              disabled={state.isProcessing || (!inputGoal && !state.goal)}
              className="w-full bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all border border-slate-700/50 active:scale-[0.98]"
            >
              <Play size={14} fill="currentColor" />
              <span className="text-xs tracking-wider uppercase">เริ่มวิเคราะห์ข้อมูล</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 backdrop-blur-md">
          <h2 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2.5 tracking-widest">
            <Settings size={14} className="text-emerald-500" /> ข้อมูลระบบอัจฉริยะ
          </h2>
          <div className="space-y-3.5">
            <ParamItem label="เครื่องมือตรวจสอบ" value="Gemini-3-Flash" />
            <ParamItem label="การยืนยันข้อมูล" value="Search-Realtime" />
            <ParamItem label="โหมดตัดสินใจ" value="Actionable-Signals" />
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard title="สถานะปัจจุบัน" value={
            state.currentStage === LifecycleStage.AUTO_INIT ? "กำลังหาจังหวะลงทุน..." :
            state.currentStage === LifecycleStage.RECEIVE_GOAL ? "วิเคราะห์เป้าหมาย" :
            state.currentStage === LifecycleStage.PLAN ? "วางแผนเชิงรุก" :
            state.currentStage === LifecycleStage.DECOMPOSE ? "แยกส่วนงาน" :
            state.currentStage === LifecycleStage.EXECUTE ? "กำลังฟันธงสัญญาณ" :
            state.currentStage === LifecycleStage.OBSERVE ? "ตรวจสอบตลาด" :
            state.currentStage === LifecycleStage.REFLECT ? "สรุปคำแนะนำ" : "พร้อมทำกำไร"
          } icon={<Activity className="text-emerald-400" size={18} />} loading={state.isProcessing} />
          <StatCard title="สัญญาณที่พร้อม" value={`${state.tasks.filter(t => t.status === 'completed').length} / ${state.tasks.length} สำเร็จ`} icon={<Layers className="text-blue-400" size={18} />} />
          <StatCard title="ความน่าเชื่อถือ" value={state.tasks.some(t => t.sources && t.sources.length > 0) ? "ยืนยันผลแล้ว" : "รอยืนยัน"} icon={<Globe className="text-purple-400" size={18} />} />
        </div>

        <div className="flex-1 grid grid-cols-1 xl:grid-cols-2 gap-4 min-h-0">
          <section className="bg-slate-900/50 border border-slate-800 rounded-2xl flex flex-col min-h-[400px] shadow-xl overflow-hidden backdrop-blur-sm">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/30">
              <h2 className="text-sm font-bold flex items-center gap-2.5 uppercase tracking-tighter text-slate-200">
                <ChevronRight size={20} className="text-blue-500" /> ตารางการตัดสินใจวันนี้
              </h2>
            </div>
            <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-4">
              {state.tasks.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-800 gap-5 opacity-40">
                  <Database size={64} strokeWidth={1.5} className="animate-pulse" />
                  <p className="text-xs font-black uppercase tracking-[0.3em] text-center max-w-[200px]">รอเอไอสรุปสัญญาณ ซื้อ/ขาย/ถือ</p>
                </div>
              ) : (
                state.tasks.map(task => <TaskCard key={task.id} task={task} />)
              )}
            </div>
          </section>

          <section className="bg-slate-900/50 border border-slate-800 rounded-2xl flex flex-col min-h-[400px] shadow-xl overflow-hidden backdrop-blur-sm">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/40">
              <h2 className="text-sm font-bold flex items-center gap-2.5 uppercase tracking-tighter text-emerald-500">
                <Terminal size={20} /> ระบบตรวจสอบเรียลไทม์
              </h2>
            </div>
            <div className="p-5 flex-1 overflow-y-auto font-mono text-[11px] space-y-3 bg-slate-950/40 custom-scrollbar selection:bg-emerald-500/40">
              {state.logs.map((log, i) => (
                <div key={i} className="flex gap-3 animate-in fade-in slide-in-from-left-2 border-l-2 border-slate-800/50 pl-4 py-1 hover:bg-slate-800/20 transition-colors">
                  <span className="text-slate-600 shrink-0 font-light opacity-60">
                    [{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}]
                  </span>
                  <span className="text-blue-500/80 font-black uppercase tracking-tighter shrink-0 min-w-[80px]">
                    {log.stage === LifecycleStage.EXECUTE ? "ปฏิบัติงาน" : "ระบบ"}
                  </span>
                  <span className="text-slate-300 leading-relaxed font-medium">{log.message}</span>
                </div>
              ))}
              <div ref={logEndRef} />
            </div>
          </section>
        </div>

        <div className={`fixed bottom-6 right-6 z-50 transition-all duration-500 ease-out ${showChat ? 'w-80 md:w-[400px]' : 'w-14 h-14'}`}>
          {!showChat ? (
            <button onClick={() => setShowChat(true)} className="w-14 h-14 bg-emerald-600 text-white rounded-full shadow-[0_0_30px_rgba(16,185,129,0.3)] flex items-center justify-center hover:bg-emerald-500 hover:scale-110 transition-all active:scale-90 border border-emerald-400/30 group">
              <MessageSquare size={24} className="group-hover:rotate-12 transition-transform" />
            </button>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-[0_10px_50px_rgba(0,0,0,0.5)] flex flex-col h-[550px] overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-10 border-emerald-500/10">
              <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-500">
                    <BrainCircuit size={18} />
                  </div>
                  <div>
                    <span className="font-bold text-xs uppercase tracking-widest text-white">ปรึกษาเจาะลึก</span>
                  </div>
                </div>
                <button onClick={() => setShowChat(false)} className="text-slate-500 hover:text-white p-2 hover:bg-slate-800 rounded-lg transition-colors">
                  <ChevronRight size={20} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar bg-slate-950/30">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[90%] p-4 rounded-2xl text-[12px] leading-relaxed shadow-sm ${msg.role === 'user' ? 'bg-emerald-600/10 text-emerald-100 border border-emerald-500/20' : 'bg-slate-800/80 text-slate-200 border border-slate-700/50'}`}>
                      {msg.isThinking ? "กำลังวิเคราะห์เหตุผล..." : <div className="whitespace-pre-wrap">{msg.text}</div>}
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <div className="p-4 bg-slate-900 border-t border-slate-800">
                <div className="flex gap-2.5">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                    placeholder="ถามเพิ่มเติมเรื่องหุ้นวันนี้..."
                    className="flex-1 bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-3 text-xs outline-none focus:ring-1 focus:ring-emerald-500/40 focus:border-emerald-500/40 transition-all placeholder:text-slate-700"
                  />
                  <button onClick={handleSendChat} disabled={isChatting} className="p-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-500 disabled:opacity-50 transition-all active:scale-95">
                    <Send size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 20px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #334155; }
        @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .animate-spin-slow { animation: spin-slow 8s linear infinite; }
      `}</style>
    </div>
  );
};

export default App;
