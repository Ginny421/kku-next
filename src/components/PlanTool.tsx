import React, { useState, useEffect } from 'react';
import { DayPlan } from '../types';

interface PlanToolProps {
  seedText: string;
  faculty: string;
  year: string;
}

export default function PlanTool({ seedText, faculty, year }: PlanToolProps) {
  const [inputText, setInputText] = useState(seedText);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<DayPlan | null>(null);

  const [icsFileName, setIcsFileName] = useState<string>('');
  const [icsData, setIcsData] = useState<string>('');

  // Automatically run plan if seedText is provided upon view mount
  useEffect(() => {
    if (seedText.trim()) {
      setInputText(seedText);
      generatePlan(seedText, '');
    } else {
      // Clear plan if no seed and input is cleared
      setPlan(null);
    }
  }, [seedText]);

  const generatePlan = async (textToUse: string, activeIcsData?: string) => {
    if (!textToUse.trim()) return;
    setLoading(true);
    setError(null);

    // Get current date representation in Thai and English
    const getTodayString = () => {
      const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
      return new Date().toLocaleDateString('th-TH', options);
    };
    const getTodayStringEn = () => {
      const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
      return new Date().toLocaleDateString('en-US', options);
    };
    const currentDateStr = `${getTodayString()} (${getTodayStringEn()})`;

    const finalIcsData = activeIcsData !== undefined ? activeIcsData : icsData;

    try {
      const response = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText: textToUse,
          icsData: finalIcsData || undefined,
          currentDate: currentDateStr,
          faculty,
          year,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || 'Failed to generate day plan');
      }

      const data = await response.json();
      setPlan(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'เกิดข้อผิดพลาดขณะจัดตารางเรียน โปรดลองอีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  const handleIcsUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.ics')) {
      setError('ระบบรองรับเฉพาะไฟล์นามสกุล .ics เท่านั้น');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setIcsData(text);
      setIcsFileName(file.name);
      setError(null);
      // Automatically regenerate plan with new ICS data if inputText is present
      if (inputText.trim()) {
        generatePlan(inputText, text);
      }
    };
    reader.onerror = () => {
      setError('ไม่สามารถอ่านไฟล์ .ics ได้ โปรดลองอีกครั้ง');
    };
    reader.readAsText(file);
  };

  const handleRemoveIcs = () => {
    setIcsFileName('');
    setIcsData('');
    // Automatically regenerate plan without ICS data if inputText is present
    if (inputText.trim()) {
      generatePlan(inputText, '');
    }
  };

  const handleRun = () => {
    if (!inputText.trim()) {
      setError('โปรดระบุภารกิจ คลาสเรียน หรือเดดไลน์ของวันนี้ก่อน');
      return;
    }
    generatePlan(inputText);
  };

  return (
    <div className="py-8 bg-white text-[#111418] font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Explanations and Actions */}
        <div className="lg:col-span-4 space-y-5">
          <div>
            <span className="block font-mono text-xs text-[#FF5A1F] font-bold uppercase tracking-widest mb-1">
              01 / PLAN
            </span>
            <div className="flex items-baseline space-x-3">
              <span className="font-display text-5xl font-black text-[#FF5A1F] select-none leading-none">01</span>
              <h3 className="font-display text-3xl font-black tracking-tight uppercase leading-none text-[#111418]">
                Plan My Day
              </h3>
            </div>
          </div>
          <p className="font-sans text-sm text-[#111418]/80 leading-relaxed">
            โยนภารกิจ คลาสเรียน หรือเดดไลน์ของวันนี้ทั้งหมดเข้ามา 
            แล้วให้รุ่นพี่ AI ช่วยจัดตารางเวลาที่ทำได้จริงและมีประสิทธิภาพที่สุด 
            พร้อมชี้เป้าจุดที่ควรเริ่มลุยทันที
          </p>
          <div className="pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleRun}
              className="w-full px-8 py-4 bg-[#FF5A1F] text-white font-mono text-xs tracking-widest uppercase hover:bg-orange-600 border-2 border-[#111418] shadow-[4px_4px_0px_0px_rgba(17,20,24,1)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? 'GENERATING PLAN · · ·' : 'RUN DAY ORGANIZER ↳'}
            </button>
          </div>
        </div>

        {/* Right Column: Tailored Input and Output Results */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Custom Input Textarea for Plan */}
          <div className="space-y-3">
            <label className="block font-mono text-[11px] text-[#1B5CFF] tracking-wider uppercase font-bold">
              Today's Agenda / ระบุภารกิจหรือตารางเรียนของคุณสำหรับวันนี้
            </label>
            <div className="border-2 border-[#111418] p-4 bg-[#F5F7FA] shadow-[3px_3px_0px_0px_rgba(17,20,24,1)]">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="w-full text-base font-bold bg-transparent outline-none placeholder-[#111418]/30 text-[#111418] border-none resize-none min-h-[100px]"
                placeholder="เช่น เรียนเช้า 09:00 - 12:00, นัดทำงานกลุ่มบ่ายสอง, สรุปสรุปวิชาวิทย์ส่งห้าโมงเย็น"
              />
            </div>
          </div>

          {/* Optional Class Schedule (.ics) Import */}
          <div className="border-2 border-[#111418] p-4 bg-white shadow-[3px_3px_0px_0px_rgba(17,20,24,1)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase text-[#1B5CFF]">
                Class Schedule (.ics) / ตารางเรียนดิจิทัล (.ics) [Optional]
              </span>
              {icsFileName && (
                <button
                  type="button"
                  onClick={handleRemoveIcs}
                  className="px-2 py-1 bg-[#FF5A1F] text-white border-2 border-[#111418] text-[10px] font-mono font-black uppercase hover:bg-orange-600 transition-all cursor-pointer"
                >
                  ลบ ×
                </button>
              )}
            </div>
            {icsFileName ? (
              <div className="p-3 bg-[#F5F7FA] border-2 border-dashed border-[#111418]/30 flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-bold text-[#111418] truncate max-w-xs sm:max-w-md">
                  FILE: {icsFileName}
                </span>
                <span className="font-mono text-[9px] uppercase bg-green-100 text-green-800 border-2 border-green-800 px-1.5 py-0.5 font-bold shrink-0">
                  LOADED
                </span>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center p-5 bg-[#F5F7FA] hover:bg-white border-2 border-dashed border-[#111418]/30 cursor-pointer transition-all">
                <span className="font-sans text-xs font-bold text-[#111418]/70">
                  📥 อัปโหลดตารางเรียน (.ics)
                </span>
                <span className="font-mono text-[9px] uppercase text-[#111418]/40 mt-1 font-bold">
                  Drag & drop or click to upload
                </span>
                <input
                  type="file"
                  accept=".ics"
                  onChange={handleIcsUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Loading state */}
          {loading && (
            <div className="space-y-6 animate-pulse pt-4">
              <div className="h-6 bg-[#F5F7FA] w-1/3 border-2 border-[#111418]"></div>
              <div className="p-6 border-2 border-[#111418] bg-[#F5F7FA] space-y-3">
                <div className="h-8 bg-white w-1/2"></div>
                <div className="h-4 bg-white w-5/6"></div>
              </div>
              <div className="space-y-3">
                <div className="h-12 bg-[#F5F7FA] border-2 border-[#111418] w-full"></div>
                <div className="h-12 bg-[#F5F7FA] border-2 border-[#111418] w-full"></div>
              </div>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="border-2 border-[#FF5A1F] p-6 bg-brand-orange/5 text-[#111418] space-y-4 rounded-none">
              <h4 className="font-mono text-xs font-bold text-[#FF5A1F] uppercase">
                UNABLE TO PROCESS PLAN / มีข้อผิดพลาด
              </h4>
              <p className="text-sm font-sans">{error}</p>
              <button
                type="button"
                onClick={handleRun}
                className="px-6 py-2.5 border-2 border-[#FF5A1F] text-[#FF5A1F] hover:bg-[#FF5A1F] hover:text-white transition-all font-mono text-[11px] tracking-wider uppercase font-bold"
              >
                RETRY GENERATION ↳
              </button>
            </div>
          )}

          {/* Plan Results */}
          {!loading && !error && plan && (
            <div className="space-y-8 pt-4 border-t-2 border-[#E3E6EB]">
              
              {/* Header Overview */}
              <div className="border-b-2 border-[#111418] pb-4">
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
                  <span className="font-mono text-xs text-[#1B5CFF] uppercase tracking-wider font-bold">
                    DAY FOCUS · {plan.date || 'TODAY'}
                  </span>
                </div>
                <h4 className="font-display text-2xl font-black mt-2 text-[#111418] uppercase">
                  {plan.focus}
                </h4>
              </div>

              {/* Start Here / Primary Focus */}
              <div className="border-l-8 border-[#FF5A1F] border-2 border-[#111418] bg-[#F5F7FA] p-6 space-y-3 shadow-[4px_4px_0px_0px_rgba(17,20,24,1)]">
                <span className="font-mono text-[10px] font-bold text-[#FF5A1F] uppercase tracking-widest block">
                  START HERE / จุดที่ต้องเริ่มลุยก่อนตัวอื่น
                </span>
                <h5 className="font-sans text-xl font-black text-[#111418]">
                  {plan.startHere.title}
                </h5>
                <p className="font-sans text-sm text-[#111418]/80 leading-relaxed font-bold">
                  {plan.startHere.description}
                </p>
                <p className="font-mono text-[11px] text-[#1B5CFF] font-bold">
                  ↳ REASON: {plan.startHere.reason}
                </p>
              </div>

              {/* Scheduled Timeline */}
              <div className="space-y-3">
                <span className="block font-mono text-[11px] text-[#1B5CFF] tracking-wider uppercase mb-2 font-bold">
                  TIMELINE / ลำดับเวลาในวันนี้
                </span>
                
                <div className="border-2 border-[#111418] divide-y-2 divide-[#111418] shadow-[3px_3px_0px_0px_rgba(17,20,24,1)]">
                  {plan.schedule.map((block, idx) => {
                    const isHighPriority = block.priority === 'high';
                    return (
                      <div
                        key={idx}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white hover:bg-[#F5F7FA] transition-all"
                      >
                        <div className="space-y-1.5 sm:max-w-[75%]">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-[#1B5CFF]">
                              {block.time}
                            </span>
                            <span className={`px-2 py-0.5 text-[9px] font-mono uppercase border-2 font-bold ${
                              isHighPriority 
                                ? 'bg-[#FF5A1F]/10 border-[#FF5A1F] text-[#FF5A1F]' 
                                : 'bg-[#111418]/5 border-[#111418] text-[#111418]/80'
                            }`}>
                              {block.priority}
                            </span>
                            <span className="px-2 py-0.5 text-[9px] font-mono uppercase bg-[#1B5CFF]/5 border-2 border-[#1B5CFF] text-[#1B5CFF] font-bold">
                              {block.type}
                            </span>
                          </div>
                          <h6 className="font-sans text-sm font-black text-[#111418]">
                            {block.title}
                          </h6>
                          <p className="font-sans text-xs text-[#111418]/70 leading-relaxed font-bold">
                            {block.description}
                          </p>
                        </div>
                        <div className="font-mono text-[11px] text-[#111418]/40 text-right font-bold">
                          {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tips from KKU Senior */}
              {plan.tips && plan.tips.length > 0 && (
                <div className="border-2 border-[#111418] p-6 space-y-4 bg-[#F5F7FA] shadow-[4px_4px_0px_0px_rgba(17,20,24,1)]">
                  <span className="font-mono text-xs text-[#1B5CFF] tracking-wider uppercase block font-bold">
                    SENIOR TIPS / คำแนะนำจากรุ่นพี่
                  </span>
                  <ul className="space-y-2">
                    {plan.tips.map((tip, idx) => (
                      <li key={idx} className="font-sans text-sm text-[#111418]/80 flex items-start gap-2">
                        <span className="font-mono text-[#FF5A1F] text-xs font-bold">·</span>
                        <span className="font-bold">{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}
