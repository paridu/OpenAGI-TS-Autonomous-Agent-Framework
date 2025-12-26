
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Terminal, BrainCircuit, Activity, Settings, Play, Cpu, Layers, 
  ChevronRight, Database, MessageSquare, Send, Volume2, Globe, Sparkles, TrendingUp, ExternalLink,
  Copy, Check, Download, Share2, AlertCircle, ArrowUpCircle, ArrowDownCircle, MinusCircle, VolumeX, Square, LayoutGrid
} from 'lucide-react';
import { ExecutionState, LifecycleStage, Task, ChatMessage, MatrixItem } from './types';
import { Admin } from './framework/core/Admin';
import { llmChatWithThinking, llmSpeak, llmStopSpeak } from './framework/llm/geminiAdapter';

const ParamItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between text-[11px]">
    <span className="text-slate-500 font-medium uppercase tracking-tighter">{label}</span>
    <span className="text-emerald-400 font-mono font-bold">{value}</span>
  </div>
);

const EisenhowerMatrix: React.FC<{ items: MatrixItem[] }> = ({ items }) => {
  const quadrants = [
    { id: 1, title: "Q1: ทำทันที (Do Now)", sub: "สำคัญ & เร่งด่วน", color: "border-rose-500/40 bg-rose-500/5 text-rose-400" },
    { id: 2, title: "Q2: วางแผน (Plan)", sub: "สำคัญแต่ไม่เร่งด่วน", color: "border-emerald-500/40 bg-emerald-500/5 text-emerald-400" },
    { id: 3, title: "Q3: เฝ้าระวัง (Watch)", sub: "ไม่สำคัญแต่เร่งด่วน", color: "border-amber-500/40 bg-amber-500/5 text-amber-400" },
    { id: 4, title: "Q4: หลีกเลี่ยง (Avoid)", sub: "ไม่สำคัญ & ไม่เร่งด่วน", color: "border-slate-700/40 bg-slate-800/20 text-slate-500" },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 h-full min-h-[400px]">
      {quadrants.map(q => (
        <div key={q.id} className={`border p-4 rounded-2xl flex flex-col gap-3 ${q.color} transition-all duration-500 hover:scale-[1.01] overflow-hidden relative`}>
          <div className="flex flex-col">
            <h4 className="text-[12px] font-black uppercase tracking-tight">{q.title}</h4>
            <span className="text-[9px] opacity-60 font-bold uppercase tracking-widest">{q.sub}</span>
          </div>
          
          <div className="flex-1 flex flex-col gap-2 overflow-y-auto max-h-[180px] custom-scrollbar pr-2">
            {items.filter(i => i.quadrant === q.id).length === 0 ? (
              <div className="flex-1 flex items-center justify-center opacity-20 border-2 border-dashed border-current rounded-xl py-4">
                <span className="text-[10px] uppercase font-bold tracking-widest italic">ว่าง</span>
              </div>
            ) : (
              items.filter(i => i.quadrant === q.id).map((item, idx) => (
                <div key={idx} className="bg-slate-950/40 border border-current/20 p-2.5 rounded-xl animate-in zoom-in-95 duration-300">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-black tracking-tighter">{item.symbol}</span>
                    <div className="px-1.5 py-0.5 rounded bg-current/10 text-[8px] font-black uppercase">{item.action}</div>
                  </div>
                  <p className="text-[10px] leading-tight opacity-80">{item.reason}</p>
                </div>
              ))
            )}
          </div>
        </div>
      ))}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-10 hidden md:block">
        <div className="w-[1px] h-[400px] bg-white"></div>
        <div className="w-[400px] h-[1px] bg-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>
      </div>
    </div>
  );
};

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
      const cleanOutput = task.output.replace(/[*#_`]/g, '');
      const textToSpeak = `สรุปผลภารกิจ ${task.title}. ${cleanOutput}`;
      await llmSpeak(textToSpeak);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSpeaking(false);
    }
  };

  const handleStopSpeak = () => {
    llmStopSpeak();
    setIsSpeaking(false);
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
          {isSpeaking ? (
            <button onClick={handleStopSpeak} className="p-1.5 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg animate-pulse">
              <Square size={14} fill="currentColor" />
            </button>
          ) : (
            <button onClick={handleSpeak} disabled={!task.output} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-emerald-400 transition-colors disabled:opacity-30">
              <Volume2 size={14} />
            </button>
          )}
          <button onClick={handleCopy} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-emerald-400">
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </div>
      </div>
      
      <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">{task.description}</p>
      
      {task.output && (
        <div className="mt-2 p-3 bg-slate-950/80 rounded-lg border border-slate-800 shadow-inner">
          <div className="text-[11px] text-slate-200 whitespace-pre-wrap">{task.output}</div>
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
    matrix: [],
    logs: [],
    memory: [],
    isProcessing: false,
  });

  const [inputGoal, setInputGoal] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [activeTab, setActiveTab] = useState<'tasks' | 'matrix'>('tasks');
  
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
              <p className="text-[10px] text-slate-400 font-bold tracking-[0.2em] uppercase opacity-70">Eisenhower Strategy</p>
            </div>
          </div>

          <div className="space-y-4 relative z-10">
            <button
              onClick={handleAutopilot}
              disabled={state.isProcessing}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 font-bold py-3.5 rounded-xl flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/20 group overflow-hidden relative"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
              <LayoutGrid size={18} className="group-hover:rotate-12 transition-transform" />
              <span className="tracking-tight">สรุป Matrix อัตโนมัติ</span>
            </button>

            <div className="relative group">
              <textarea
                value={state.goal || inputGoal}
                onChange={(e) => setInputGoal(e.target.value)}
                placeholder="ระบุหุ้นที่ต้องการจัดกลุ่มเข้า Matrix..."
                disabled={state.isProcessing}
                className="w-full h-28 bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-xs focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/50 outline-none transition-all resize-none placeholder:text-slate-700 leading-relaxed font-medium"
              />
            </div>
            
            <button
              onClick={handleStart}
              disabled={state.isProcessing || (!inputGoal && !state.goal)}
              className="w-full bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all border border-slate-700/50 active:scale-[0.98]"
            >
              <Play size={14} fill="currentColor" />
              <span className="text-xs tracking-wider uppercase">เริ่มประมวลผลกลยุทธ์</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard title="สถานะปัจจุบัน" value={
            state.currentStage === LifecycleStage.GENERATE_MATRIX ? "กำลังจัดกลุ่ม Matrix..." :
            state.currentStage === LifecycleStage.EXECUTE ? "กำลังวิจัยข้อมูลหุ้น..." :
            state.currentStage === LifecycleStage.REFLECT ? "วิเคราะห์เสร็จสมบูรณ์" : "ระบบพร้อมทำงาน"
          } icon={<Activity className="text-emerald-400" size={18} />} loading={state.isProcessing} />
          <StatCard title="หุ้นในระบบ" value={`${state.tasks.length} ตัววิเคราะห์แล้ว`} icon={<Layers className="text-blue-400" size={18} />} />
          <StatCard title="สมาธิ AI" value={state.isProcessing ? "ระดับสูงสุด" : "ปกติ"} icon={<Cpu className="text-purple-400" size={18} />} />
        </div>

        <div className="flex-1 grid grid-cols-1 xl:grid-cols-2 gap-4 min-h-0">
          <section className="bg-slate-900/50 border border-slate-800 rounded-2xl flex flex-col min-h-[500px] shadow-xl overflow-hidden backdrop-blur-sm relative">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/30">
              <div className="flex gap-4">
                <button onClick={() => setActiveTab('tasks')} className={`text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'tasks' ? 'text-emerald-400 border-b-2 border-emerald-400 pb-1' : 'text-slate-500'}`}>ขั้นตอนงาน</button>
                <button onClick={() => setActiveTab('matrix')} className={`text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'matrix' ? 'text-emerald-400 border-b-2 border-emerald-400 pb-1' : 'text-slate-500'}`}>Eisenhower Matrix</button>
              </div>
            </div>
            
            <div className="p-5 overflow-y-auto custom-scrollbar flex-1">
              {activeTab === 'tasks' ? (
                <div className="space-y-4">
                  {state.tasks.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-800 opacity-20 py-20">
                      <Database size={64} />
                      <p className="text-xs font-black uppercase tracking-widest">รอดำเนินการ</p>
                    </div>
                  ) : (
                    state.tasks.map(task => <TaskCard key={task.id} task={task} />)
                  )}
                </div>
              ) : (
                <div className="h-full flex flex-col">
                   <div className="mb-4 bg-slate-950/40 p-3 rounded-xl border border-slate-800">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-tighter mb-1 flex items-center gap-2">
                      <TrendingUp size={14} className="text-emerald-400" /> คำอธิบายเกณฑ์วิเคราะห์
                    </h3>
                    <p className="text-[10px] text-slate-500">ระบบใช้ AI จัดกลุ่มหุ้นตาม "ความสำคัญต่อผลตอบแทนรวม" และ "ความเร่งด่วนของเทคนิคและข่าวสาร" เพื่อช่วยคุณจัดลำดับความสำคัญในการเทรด</p>
                  </div>
                  {state.matrix.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-800 opacity-20 border-2 border-dashed border-slate-800 rounded-3xl">
                      <LayoutGrid size={64} />
                      <p className="text-xs font-black uppercase tracking-widest">ยังไม่มีข้อมูล Matrix</p>
                    </div>
                  ) : (
                    <EisenhowerMatrix items={state.matrix} />
                  )}
                </div>
              )}
            </div>
          </section>

          <section className="bg-slate-900/50 border border-slate-800 rounded-2xl flex flex-col min-h-[500px] shadow-xl overflow-hidden backdrop-blur-sm">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/40">
              <h2 className="text-sm font-bold flex items-center gap-2.5 uppercase tracking-tighter text-emerald-500">
                <Terminal size={20} /> ระบบตรวจสอบเรียลไทม์
              </h2>
            </div>
            <div className="p-5 flex-1 overflow-y-auto font-mono text-[11px] space-y-3 bg-slate-950/40 custom-scrollbar">
              {state.logs.map((log, i) => (
                <div key={i} className="flex gap-3 border-l-2 border-slate-800/50 pl-4 py-1">
                  <span className="text-slate-600 shrink-0 opacity-60">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                  <span className="text-blue-500/80 font-black uppercase tracking-tighter shrink-0">{log.stage}</span>
                  <span className="text-slate-300 font-medium">{log.message}</span>
                </div>
              ))}
              <div ref={logEndRef} />
            </div>
          </section>
        </div>

        {/* Chat UI */}
        <div className={`fixed bottom-6 right-6 z-50 transition-all duration-500 ease-out ${showChat ? 'w-80 md:w-[400px]' : 'w-14 h-14'}`}>
          {!showChat ? (
            <button onClick={() => setShowChat(true)} className="w-14 h-14 bg-emerald-600 text-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-all active:scale-90 border border-emerald-400/30">
              <MessageSquare size={24} />
            </button>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col h-[550px] overflow-hidden border-emerald-500/10">
              <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-500"><BrainCircuit size={18} /></div>
                  <span className="font-bold text-xs uppercase tracking-widest text-white">กลยุทธ์เสริม</span>
                </div>
                <button onClick={() => setShowChat(false)} className="text-slate-500 hover:text-white p-2 hover:bg-slate-800 rounded-lg"><ChevronRight size={20} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar bg-slate-950/30">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[90%] p-4 rounded-2xl text-[12px] leading-relaxed shadow-sm ${msg.role === 'user' ? 'bg-emerald-600/10 text-emerald-100 border border-emerald-500/20' : 'bg-slate-800/80 text-slate-200 border border-slate-700/50'}`}>
                      {msg.isThinking ? "..." : <div className="whitespace-pre-wrap">{msg.text}</div>}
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
                    placeholder="ถามเพิ่มเติมเรื่องกลยุทธ์..."
                    className="flex-1 bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-3 text-xs outline-none focus:ring-1 focus:ring-emerald-500/40"
                  />
                  <button onClick={handleSendChat} disabled={isChatting} className="p-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-500 active:scale-95">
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
      `}</style>
    </div>
  );
};

export default App;
