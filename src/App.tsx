import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StudentContext } from './types';
import PlanTool from './components/PlanTool';
import AskTool from './components/AskTool';
import WriteTool from './components/WriteTool';
import LearnTool from './components/LearnTool';
import FaqSection from './components/FaqSection';

const FACULTIES = [
  'General',
  'Engineering (วิศวะ)',
  'Science (วิทยาศาสตร์)',
  'Medicine (แพทยศาสตร์)',
  'Business & Accountancy (บริหาร)',
  'Humanities & Social Sciences (มนุษยศาสตร์)',
  'Architecture (สถาปัตย์)',
  'Agriculture (เกษตรศาสตร์)',
  'Informatics (วิทยาลัยการคอมพิวเตอร์)',
];

const YEARS = [
  { value: '1', label: 'YEAR 1 (เฟรชชี่)' },
  { value: '2', label: 'YEAR 2' },
  { value: '3', label: 'YEAR 3' },
  { value: '4', label: 'YEAR 4 (ปีสุดท้าย)' },
  { value: 'grad', label: 'GRADUATE (ป.โท-เอก)' },
];

const EXAMPLES = [
  {
    text: "จัดตารางวันนี้ให้หน่อย มีเรียน 2 ตัว ส่งงาน 5 โมง",
    label: "PLAN · จัดตารางวันนี้",
    view: 'plan' as const,
  },
  {
    text: "ยืมหนังสือห้องสมุดกลางยังไง",
    label: "ASK · ยืมหนังสือห้องสมุด",
    view: 'ask' as const,
  },
  {
    text: "ช่วยร่างเมลขอเลื่อนส่งงานกับอาจารย์",
    label: "WRITE · ร่างเมลส่งอาจารย์",
    view: 'write' as const,
  },
  {
    text: "อธิบาย normalization แบบเข้าใจง่าย",
    label: "LEARN · อธิบาย Normalization",
    view: 'learn' as const,
  },
];

type ViewType = 'home' | 'plan' | 'ask' | 'write' | 'learn';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('home');
  const [seed, setSeed] = useState<string>('');
  const [context, setContext] = useState<StudentContext>({
    faculty: 'General',
    year: '1',
    customText: '',
  });

  const [queryInput, setQueryInput] = useState('');
  const [isClassifierLoading, setIsClassifierLoading] = useState(false);
  const [isApiOk, setIsApiOk] = useState<boolean | null>(null);
  const [routerError, setRouterError] = useState<string | null>(null);

  // Health check on API key status
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setIsApiOk(data.apiKeyConfigured))
      .catch(() => setIsApiOk(false));
  }, []);

  // Scroll to top and reset seed when views transition
  const handleNavigate = (view: ViewType, newSeed: string = '') => {
    setSeed(newSeed);
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Submit main Landing input to the classifier API
  const handleQuerySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = queryInput.trim();
    if (!text) return;

    setIsClassifierLoading(true);
    setRouterError(null);

    try {
      const response = await fetch('/api/route-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: text }),
      });

      if (!response.ok) {
        throw new Error('Routing failure');
      }

      const data = await response.json();
      const detectedIntent = (data.intent || 'ASK').toLowerCase();
      
      const validViews: ViewType[] = ['plan', 'ask', 'write', 'learn'];
      if (validViews.includes(detectedIntent as any)) {
        handleNavigate(detectedIntent as ViewType, text);
      } else {
        // Fallback
        handleNavigate('ask', text);
      }
      setQueryInput('');
    } catch (err) {
      console.error('Classification error, using fallback:', err);
      setRouterError('โมเดลวิเคราะห์ความต้องการขัดข้องชั่วคราว โปรดเลือกเครื่องมือด่วนที่ต้องการใช้งานด้านล่างนี้');
    } finally {
      setIsClassifierLoading(false);
    }
  };

  const handleExampleClick = (text: string, targetView: ViewType) => {
    handleNavigate(targetView, text);
  };

  return (
    <div className="min-h-screen bg-white text-[#111418] selection:bg-[#FF5A1F] selection:text-white font-sans antialiased border-8 border-[#111418]">
      
      {/* API Key Warning Banner */}
      {isApiOk === false && (
        <div className="bg-[#111418] text-white py-3.5 px-6 border-b-2 border-[#FF5A1F] text-center flex flex-col sm:flex-row justify-center items-center gap-2">
          <span className="font-mono text-[10px] tracking-widest bg-[#FF5A1F] text-white px-2 py-0.5 uppercase font-bold">
            DEMO MODE
          </span>
          <p className="text-xs font-mono tracking-wide font-bold">
            PLEASE CONFIGURE YOUR <strong className="text-[#FF5A1F]">GEMINI_API_KEY</strong> IN THE SECRETS PANEL IN THE BOTTOM LEFT TO ENABLE LIVE AI ENGINE.
          </p>
        </div>
      )}

      {/* Top bar for Tool Views / Navigation Chrome */}
      {currentView !== 'home' ? (
        <header className="sticky top-0 z-50 bg-white border-b-2 border-[#111418] px-6 sm:px-12 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <button
              onClick={() => handleNavigate('home')}
              className="flex items-center space-x-2 font-mono text-xs font-black uppercase tracking-wider text-[#FF5A1F] hover:text-[#111418] transition-all cursor-pointer"
            >
              <span>← กลับหน้าหลัก</span>
            </button>
            <div className="hidden md:flex items-center space-x-2.5">
              <span className="h-4 w-[2px] bg-[#E3E6EB]" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#111418]/60">
                CONTEXT: {context.faculty} · YEAR {context.year}
              </span>
            </div>
          </div>

          {/* Active Tool Switcher */}
          <nav className="flex items-center space-x-1 border-2 border-[#111418] bg-[#F5F7FA] p-1.5 overflow-x-auto max-w-full">
            {(['plan', 'ask', 'write', 'learn'] as const).map((viewKey) => {
              const isActive = currentView === viewKey;
              return (
                <button
                  key={viewKey}
                  onClick={() => handleNavigate(viewKey, '')}
                  className={`px-3 py-1.5 font-mono text-[11px] font-black uppercase tracking-widest transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-[#FF5A1F] text-white' 
                      : 'text-[#111418] hover:bg-white'
                  }`}
                >
                  {viewKey}
                </button>
              );
            })}
          </nav>
        </header>
      ) : (
        /* Navigation Header on Home view */
        <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b-2 border-[#111418]">
          <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 h-20 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="bg-[#FF5A1F] text-white text-[11px] font-mono px-2 py-0.5 tracking-tighter uppercase font-bold">
                PROTOTYPE v1.2
              </div>
              <span className="font-mono text-[11px] uppercase tracking-widest font-black text-[#111418]">
                KKU NEXT / THE EVERYDAY SUPER APP
              </span>
            </div>
            
            <nav className="hidden lg:flex items-center space-x-8 font-mono text-[11px] uppercase tracking-widest text-[#1B5CFF]">
              <button onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-brand-orange transition-colors font-bold cursor-pointer">ABOUT</button>
              <button onClick={() => document.getElementById('workflow')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-brand-orange transition-colors font-bold cursor-pointer">WORKFLOW</button>
              <button onClick={() => document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-brand-orange transition-colors font-bold cursor-pointer">FAQ</button>
            </nav>
          </div>
        </header>
      )}

      {/* Main Routed views */}
      <main className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-8 min-h-[60vh]">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
          >
            {currentView === 'home' && (
              <div className="space-y-16 py-8">
                
                {/* Hero Section */}
                <div className="w-full flex flex-col lg:flex-row justify-between items-start lg:items-end gap-8 border-b-2 border-[#111418] pb-12">
                  <h1 className="font-display text-5xl sm:text-7xl md:text-8xl lg:text-[84px] leading-[0.9] font-black tracking-tight uppercase flex-1 text-[#111418]">
                    STUDYING<br/>
                    <span className="text-[#FF5A1F]">REDEFINED</span><br/>
                    FOR KKU.
                  </h1>
                  <div className="w-full lg:w-1/3 flex flex-col items-start lg:items-end text-left lg:text-right space-y-4">
                    <p className="text-sm leading-relaxed text-[#111418]/80 font-bold">
                      The AI-powered task-oriented workspace built specifically for students in Khon Kaen University. Focus on your tasks instantly, with tailored input tools.
                    </p>
                    <span className="font-mono text-[10px] uppercase text-[#111418]/50 tracking-wider font-bold block">
                      EST. 2024 · CAMPUS NATIVE EDITION
                    </span>
                  </div>
                </div>

                {/* Main Input Focus Block */}
                <div className="max-w-3xl mx-auto space-y-8 py-4">
                  <div className="text-center space-y-2">
                    <span className="font-mono text-xs text-[#1B5CFF] font-bold uppercase tracking-widest block">
                      CHOOSE YOUR INTENT / วันนี้ให้ KKU NEXT ช่วยอะไรดี?
                    </span>
                    <h2 className="font-display text-3xl sm:text-4xl font-black text-[#111418] uppercase">
                      พิมพ์สิ่งที่ต้องการจัดกระบวนการด่วน
                    </h2>
                  </div>

                  {/* Smart Input Form */}
                  <form onSubmit={handleQuerySubmit} className="space-y-4">
                    <div className="border-4 border-[#111418] p-5 bg-white shadow-[6px_6px_0px_0px_rgba(17,20,24,1)] relative">
                      <textarea
                        value={queryInput}
                        onChange={(e) => setQueryInput(e.target.value)}
                        disabled={isClassifierLoading}
                        rows={3}
                        placeholder="พิมพ์ความต้องการ เช่น: จัดตารางวันนี้มีเรียนเช้าและสรุปงาน, ยืมหนังสือหอสมุดทำยังไง, เขียนเมลลาป่วยส่งให้อาจารย์, อธิบาย polymorphism..."
                        className="w-full text-lg font-bold bg-transparent outline-none placeholder-[#111418]/30 text-[#111418] resize-none"
                      />
                      
                      <div className="border-t-2 border-[#111418]/10 pt-4 mt-3 flex flex-col sm:flex-row items-center justify-between gap-4">
                        {/* Persistent Student Context */}
                        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                          <div className="flex flex-col">
                            <span className="font-mono text-[9px] uppercase font-bold text-[#111418]/50">Faculty / คณะ</span>
                            <select
                              value={context.faculty}
                              onChange={(e) => setContext(prev => ({ ...prev, faculty: e.target.value }))}
                              className="font-mono text-xs font-bold border-2 border-[#111418] bg-white px-2.5 py-1 text-[#111418]"
                            >
                              {FACULTIES.map((fac) => (
                                <option key={fac} value={fac}>{fac}</option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col">
                            <span className="font-mono text-[9px] uppercase font-bold text-[#111418]/50">Year / ชั้นปี</span>
                            <select
                              value={context.year}
                              onChange={(e) => setContext(prev => ({ ...prev, year: e.target.value }))}
                              className="font-mono text-xs font-bold border-2 border-[#111418] bg-white px-2.5 py-1 text-[#111418]"
                            >
                              {YEARS.map((y) => (
                                <option key={y.value} value={y.value}>{y.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={isClassifierLoading || !queryInput.trim()}
                          className="w-full sm:w-auto px-8 py-3.5 bg-[#FF5A1F] text-white font-mono text-xs tracking-widest uppercase hover:bg-orange-600 border-2 border-[#111418] shadow-[3px_3px_0px_0px_rgba(17,20,24,1)] hover:shadow-none transition-all font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {isClassifierLoading ? 'ROUTING INTENT...' : 'LET\'S GO ↳'}
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Classifier error */}
                  {routerError && (
                    <div className="border-2 border-[#FF5A1F] bg-orange-50 p-4 text-center">
                      <p className="font-sans text-xs font-bold text-[#FF5A1F]">{routerError}</p>
                    </div>
                  )}

                  {/* Example chips */}
                  <div className="space-y-2">
                    <span className="block font-mono text-[10px] text-[#111418]/50 tracking-widest uppercase font-bold text-center">
                      TRY EXAMPLES / หรือเลือกกดตัวอย่างด่วนเพื่อนำทางทันที
                    </span>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {EXAMPLES.map((ex, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleExampleClick(ex.text, ex.view)}
                          className="px-4 py-2 bg-[#F5F7FA] border-2 border-[#111418] hover:bg-[#1B5CFF] hover:text-white transition-all font-sans text-xs font-bold text-[#111418] cursor-pointer"
                        >
                          {ex.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 4 Direct Tool tiles */}
                <div className="space-y-6 pt-6">
                  <div className="text-center">
                    <span className="font-mono text-xs text-[#1B5CFF] font-bold uppercase tracking-widest block">
                      DIRECT ACCESS / เข้าใช้แต่ละเครื่องมือโดยตรง
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <button
                      onClick={() => handleNavigate('plan')}
                      className="border-2 border-[#111418] p-6 bg-white hover:bg-[#FF5A1F]/5 transition-all text-left flex flex-col justify-between h-44 shadow-[4px_4px_0px_0px_rgba(17,20,24,1)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 cursor-pointer group"
                    >
                      <span className="font-display text-3xl font-black text-[#FF5A1F] group-hover:scale-105 transition-all">01</span>
                      <div>
                        <h4 className="font-sans text-base font-black text-[#111418] uppercase">PLAN · PLAN MY DAY</h4>
                        <p className="font-sans text-xs text-[#111418]/60 mt-1 font-bold">จัดตารางชีวิต จัดลำดับสิ่งที่ต้องทำก่อนหลัง</p>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavigate('ask')}
                      className="border-2 border-[#111418] p-6 bg-white hover:bg-[#1B5CFF]/5 transition-all text-left flex flex-col justify-between h-44 shadow-[4px_4px_0px_0px_rgba(17,20,24,1)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 cursor-pointer group"
                    >
                      <span className="font-display text-3xl font-black text-[#1B5CFF] group-hover:scale-105 transition-all">02</span>
                      <div>
                        <h4 className="font-sans text-base font-black text-[#111418] uppercase">ASK · ASK KKU</h4>
                        <p className="font-sans text-xs text-[#111418]/60 mt-1 font-bold">ตอบคำถามชีวิตมอ สวัสดิการ ยืมหนังสือ ทุนการศึกษา</p>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavigate('write')}
                      className="border-2 border-[#111418] p-6 bg-white hover:bg-[#FF5A1F]/5 transition-all text-left flex flex-col justify-between h-44 shadow-[4px_4px_0px_0px_rgba(17,20,24,1)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 cursor-pointer group"
                    >
                      <span className="font-display text-3xl font-black text-[#FF5A1F] group-hover:scale-105 transition-all">03</span>
                      <div>
                        <h4 className="font-sans text-base font-black text-[#111418] uppercase">WRITE · WRITE FOR ME</h4>
                        <p className="font-sans text-xs text-[#111418]/60 mt-1 font-bold">ร่างเมลถึงอาจารย์ ลาป่วย หรือทวงงานสองภาษา</p>
                      </div>
                    </button>

                    <button
                      onClick={() => handleNavigate('learn')}
                      className="border-2 border-[#111418] p-6 bg-white hover:bg-[#1B5CFF]/5 transition-all text-left flex flex-col justify-between h-44 shadow-[4px_4px_0px_0px_rgba(17,20,24,1)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 cursor-pointer group"
                    >
                      <span className="font-display text-3xl font-black text-[#1B5CFF] group-hover:scale-105 transition-all">04</span>
                      <div>
                        <h4 className="font-sans text-base font-black text-[#111418] uppercase">LEARN · QUICK EXPLAIN</h4>
                        <p className="font-sans text-xs text-[#111418]/60 mt-1 font-bold">อธิบายหัวข้อหรือประโยควิชาการยากๆ ใน 10 วินาที</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* About / Manifesto Section */}
                <section id="about" className="py-16 border-t-2 border-[#111418] scroll-mt-20">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-4 space-y-3">
                      <div className="flex items-baseline space-x-2">
                        <span className="font-display text-3xl font-black text-[#FF5A1F]">05</span>
                        <h3 className="font-display text-2xl font-black uppercase tracking-tight text-[#111418]">
                          Our Mission
                        </h3>
                      </div>
                      <span className="block font-mono text-[10px] text-[#111418]/50 uppercase tracking-widest font-bold">
                        BORN IN KHON KAEN FOR KKU STUDENTS
                      </span>
                    </div>
                    <div className="lg:col-span-8 space-y-6 text-[#111418]/80 text-sm sm:text-base leading-relaxed font-bold">
                      <p className="text-[#111418] text-lg font-black">
                        ชีวิตนักศึกษาใน มข. ไม่ควรเสียเวลาไปกับเรื่องวุ่นวายเล็กๆ น้อยๆ
                      </p>
                      <p>
                        ในหนึ่งวันเด็ก มข. ต้องเจอกับความเครียดในการจัดเวลาส่งโปรเจกต์ สอบย่อย และเรียนวิชาทั่วไป ต้องตามหาข้อมูลระเบียบการยืมหนังสือห้องสมุด หาสายรถกะป้อ KST ค้นหาวิธีขอทุนการศึกษา เขียนอีเมลหาอาจารย์เพื่อขอผ่อนผัน หรือแม้แต่อ่านสรุปบทเรียนยาวๆ ก่อนเข้าสอบย่อย
                      </p>
                      <p>
                        <strong>KKU NEXT</strong> เกิดมาเพื่อแก้ปัญหานี้โดยเฉพาะ เรานำความสามารถของ AI ระดับสูง (Gemini) มาช่วยจัดกระบวนการทำงานเหล่านี้ให้เป็นเรื่องง่ายในแอปเดียว ช่วยให้นักศึกษา มข. ทุกคนประหยัดเวลา และมีพลังไปโฟกัสกับเรื่องที่สำคัญจริงๆ
                      </p>
                    </div>
                  </div>
                </section>

                {/* Workflow Timeline Section */}
                <section id="workflow" className="py-16 border-t-2 border-[#111418] scroll-mt-20">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-4 space-y-3">
                      <div className="flex items-baseline space-x-2">
                        <span className="font-display text-3xl font-black text-[#FF5A1F]">06</span>
                        <h3 className="font-display text-2xl font-black uppercase tracking-tight text-[#111418]">
                          Workflow
                        </h3>
                      </div>
                      <span className="block font-mono text-[10px] text-[#111418]/50 uppercase tracking-widest font-bold">
                        FROM PROMPT TO SOLVED IN SECONDS
                      </span>
                    </div>
                    <div className="lg:col-span-8">
                      <div className="relative border-l-2 border-[#111418] pl-8 space-y-10">
                        <div className="relative">
                          <span className="absolute -left-[41px] top-0.5 bg-[#1B5CFF] text-white font-mono text-[10px] w-5 h-5 flex items-center justify-center rounded-none border-2 border-[#111418] font-bold">1</span>
                          <span className="font-mono text-[10px] text-[#1B5CFF] tracking-wider uppercase block mb-1 font-bold">INPUT STAGE</span>
                          <h4 className="font-sans text-sm font-black text-[#111418]">พิมพ์สิ่งที่คุณต้องการในช่องค้นหาหรือเลือกเครื่องมือ</h4>
                          <p className="font-sans text-xs text-[#111418]/60 mt-1 font-bold">ระบุปัญหาที่เจอและคณะของคุณเพื่อปรับปรุงบริบทการวิเคราะห์</p>
                        </div>

                        <div className="relative">
                          <span className="absolute -left-[41px] top-0.5 bg-[#1B5CFF] text-white font-mono text-[10px] w-5 h-5 flex items-center justify-center rounded-none border-2 border-[#111418] font-bold">2</span>
                          <span className="font-mono text-[10px] text-[#1B5CFF] tracking-wider uppercase block mb-1 font-bold">ROUTING ENGINE</span>
                          <h4 className="font-sans text-sm font-black text-[#111418]">ระบบคัดกรองอัตโนมัติจะนำทางไปเครื่องมือที่ใช่</h4>
                          <p className="font-sans text-xs text-[#111418]/60 mt-1 font-bold">จำแนกความต้องการว่าเป็นการจัดเวลา (PLAN), การถามตอบ (ASK), งานเขียน (WRITE) หรือการเรียนรู้ (LEARN)</p>
                        </div>

                        <div className="relative">
                          <span className="absolute -left-[41px] top-0.5 bg-[#1B5CFF] text-white font-mono text-[10px] w-5 h-5 flex items-center justify-center rounded-none border-2 border-[#111418] font-bold">3</span>
                          <span className="absolute -left-[41px] top-0.5 bg-[#1B5CFF] text-white font-mono text-[10px] w-5 h-5 flex items-center justify-center rounded-none border-2 border-[#111418] font-bold">3</span>
                          <span className="font-mono text-[10px] text-[#1B5CFF] tracking-wider uppercase block mb-1 font-bold">SOLVED</span>
                          <h4 className="font-sans text-sm font-black text-[#111418]">รับคำแนะนำที่ปรับปรุงเพื่อรั้ว มข. และพร้อมใช้งาน</h4>
                          <p className="font-sans text-xs text-[#111418]/60 mt-1 font-bold">โมเดลจะให้ตารางเวลา บทสรุปสั้นๆ หรือข้อความร่างที่คัดลอกไปส่งต่อได้ในพริบตา</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* FAQ Section */}
                <FaqSection />

                {/* Final CTA Section */}
                <section className="bg-[#FF5A1F] p-12 text-white text-center border-2 border-[#111418] shadow-[6px_6px_0px_0px_rgba(17,20,24,1)]">
                  <div className="max-w-2xl mx-auto space-y-6">
                    <span className="font-mono text-xs tracking-widest text-white/80 uppercase block font-bold">
                      07 · FINAL CTA
                    </span>
                    <h2 className="font-display text-3xl sm:text-5xl font-black uppercase">
                      ขจัดความวุ่นวายในรั้ว มข. วันนี้
                    </h2>
                    <p className="font-sans text-sm max-w-lg mx-auto text-white/90 font-bold">
                      เริ่มต้นใช้งาน KKU NEXT เพื่อนเรียนอัจฉริยะคู่ใจนักศึกษา มข. เพื่อจัดระเบียบเวลา และมีพลังไปโฟกัสการเรียนได้เต็มที่
                    </p>
                    <div className="pt-4">
                      <button
                        onClick={() => window.scrollTo({ top: 400, behavior: 'smooth' })}
                        className="px-8 py-4 bg-[#111418] text-white font-mono text-xs tracking-widest uppercase border-2 border-white hover:bg-white hover:text-[#111418] transition-all font-bold cursor-pointer"
                      >
                        START REMOVING FRICTION NOW →
                      </button>
                    </div>
                  </div>
                </section>

                {/* Footer on Landing page */}
                <footer className="h-24 sm:h-20 bg-[#FF5A1F] flex flex-col sm:flex-row items-center justify-between px-6 sm:px-10 text-white font-mono text-[11px] uppercase tracking-widest border-2 border-[#111418] py-4 sm:py-0 gap-3">
                  <div className="font-bold">KKU NEXT · AI NATIVE · BORN IN KHON KAEN</div>
                  <div className="flex items-center space-x-4">
                    <span className="hidden md:inline font-bold">READY TO GET STARTED</span>
                    <button
                      onClick={() => window.scrollTo({ top: 400, behavior: 'smooth' })}
                      className="bg-white text-[#FF5A1F] px-6 py-2 font-bold hover:bg-[#111418] hover:text-white transition-all border border-[#111418] cursor-pointer"
                    >
                      LAUNCH COMPANION
                    </button>
                  </div>
                </footer>

              </div>
            )}

            {/* Render Selected Tool View */}
            {currentView === 'plan' && (
              <PlanTool
                seedText={seed}
                faculty={context.faculty}
                year={context.year}
              />
            )}

            {currentView === 'ask' && (
              <AskTool
                seedText={seed}
                faculty={context.faculty}
                year={context.year}
              />
            )}

            {currentView === 'write' && (
              <WriteTool
                seedText={seed}
                faculty={context.faculty}
                year={context.year}
              />
            )}

            {currentView === 'learn' && (
              <LearnTool
                seedText={seed}
                faculty={context.faculty}
                year={context.year}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

    </div>
  );
}
