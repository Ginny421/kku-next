import React, { useState, useEffect } from 'react';
import { ExplanationResponse } from '../types';

interface LearnToolProps {
  seedText: string;
  faculty: string;
  year: string;
}

export default function LearnTool({ seedText, faculty, year }: LearnToolProps) {
  const [inputText, setInputText] = useState(seedText);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<ExplanationResponse | null>(null);

  // Automatically execute if seedText is provided upon view mount
  useEffect(() => {
    if (seedText.trim()) {
      setInputText(seedText);
      explainConcept(seedText);
    } else {
      setExplanation(null);
    }
  }, [seedText]);

  const explainConcept = async (conceptText: string) => {
    if (!conceptText.trim()) return;
    setLoading(true);
    setError(null);
    setExplanation(null);

    try {
      const response = await fetch('/api/learn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          concept: conceptText,
          faculty,
          year,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || 'Failed to explain concept.');
      }

      const data = await response.json();
      setExplanation(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'เกิดข้อผิดพลาดในการแปลแนวคิด โปรดลองอีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  const handleRun = () => {
    if (!inputText.trim()) {
      setError('โปรดระบุหัวข้อ คำศัพท์ หรือสไลด์เนื้อหาที่ยากหรือสงสัยก่อน');
      return;
    }
    explainConcept(inputText);
  };

  return (
    <div className="py-8 bg-white text-[#111418] font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Description & Input Area */}
        <div className="lg:col-span-4 space-y-5">
          <div>
            <span className="block font-mono text-xs text-[#FF5A1F] font-bold uppercase tracking-widest mb-1">
              04 / LEARN
            </span>
            <div className="flex items-baseline space-x-3">
              <span className="font-display text-5xl font-black text-[#FF5A1F] select-none leading-none">04</span>
              <h3 className="font-display text-3xl font-black tracking-tight uppercase leading-none text-[#111418]">
                Quick Explain
              </h3>
            </div>
          </div>
          <p className="font-sans text-sm text-[#111418]/80 leading-relaxed">
            สไลด์เลคเชอร์ยาวเหยียดหรือคีย์เวิร์ดที่อ่านกี่รอบก็ไม่เข้าหัว? 
            โยนประโยคหรือคำศัพท์ยากๆ เข้ามา แล้ว AI จะเปรียบเปรยให้เข้าใจง่ายในสิบวินาที 
            พร้อมข้อสรุป 3 บรรทัดถ้วน
          </p>

          <div className="pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleRun}
              className="w-full px-8 py-4 bg-[#FF5A1F] text-white font-mono text-xs tracking-widest uppercase hover:bg-orange-600 border-2 border-[#111418] shadow-[4px_4px_0px_0px_rgba(17,20,24,1)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? 'EXPLAINING CONCEPT · · ·' : 'EXPLAIN CONCEPT ↳'}
            </button>
          </div>
        </div>

        {/* Right Column: Textarea & Output */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Custom Textarea Input */}
          <div className="space-y-3">
            <label className="block font-mono text-[11px] text-[#1B5CFF] tracking-wider uppercase font-bold">
              Topic or Term / หัวข้อหรือประโยคยากๆ ที่อยากให้เคลียร์
            </label>
            <div className="border-2 border-[#111418] p-4 bg-[#F5F7FA] shadow-[3px_3px_0px_0px_rgba(17,20,24,1)]">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="w-full text-base font-bold bg-transparent outline-none placeholder-[#111418]/30 text-[#111418] resize-none min-h-[100px]"
                placeholder="เช่น Polymorphism ใน OOP, MVC Architecture, Keynesian Theory หรือ Demand-Supply"
              />
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="space-y-6 animate-pulse pt-4">
              <div className="h-6 bg-[#F5F7FA] w-1/4 border-2 border-[#111418]"></div>
              <div className="p-8 border-2 border-[#111418] bg-[#F5F7FA] space-y-4">
                <div className="h-8 bg-white w-2/3"></div>
                <div className="h-4 bg-white w-full"></div>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="border-2 border-[#FF5A1F] p-6 bg-[#FF5A1F]/5 text-[#111418] space-y-4 rounded-none">
              <h4 className="font-mono text-xs font-bold text-[#FF5A1F] uppercase">
                EXPLAINER FAILED / ดำเนินการไม่สำเร็จ
              </h4>
              <p className="text-sm font-sans">{error}</p>
              <button
                type="button"
                onClick={handleRun}
                className="px-6 py-2.5 border-2 border-[#FF5A1F] text-[#FF5A1F] hover:bg-[#FF5A1F] hover:text-white transition-all font-mono text-[11px] tracking-wider uppercase font-bold"
              >
                TRY RETRY ↳
              </button>
            </div>
          )}

          {/* Result view */}
          {!loading && !error && explanation && (
            <div className="space-y-8 pt-4 border-t-2 border-[#E3E6EB]">
              
              {/* Concept Title */}
              <div>
                <span className="font-mono text-xs text-[#1B5CFF] uppercase tracking-wider block mb-1 font-bold">
                  CONCEPT UNDERSTOOD / เข้าใจแนวคิด
                </span>
                <h4 className="font-display text-2xl sm:text-3xl font-black text-[#111418] uppercase">
                  {explanation.concept}
                </h4>
              </div>

              {/* Analogy Card */}
              <div className="border-l-8 border-[#1B5CFF] border-2 border-[#111418] bg-white p-6 space-y-3 shadow-[4px_4px_0px_0px_rgba(17,20,24,1)] rounded-none">
                <span className="font-mono text-[10px] font-bold text-[#1B5CFF] uppercase tracking-widest block">
                  STUDENT ANALOGY / เปรียบเทียบแบบเด็ก มข.
                </span>
                <p className="font-sans text-base italic text-[#111418] leading-relaxed font-bold">
                  "{explanation.analogy}"
                </p>
              </div>

              {/* Core Explanation */}
              <div className="space-y-2">
                <span className="font-mono text-xs text-[#111418]/50 uppercase tracking-wider block font-bold">
                  PLAIN-LANGUAGE EXPLANATION / อธิบายภาษาง่ายๆ
                </span>
                <p className="font-sans text-base text-[#111418]/80 leading-relaxed font-bold">
                  {explanation.explanation}
                </p>
              </div>

              {/* Three Key Takeaways */}
              <div className="space-y-4">
                <span className="font-mono text-xs text-[#FF5A1F] uppercase tracking-wider block font-bold">
                  3 KEY TAKEAWAYS / สรุป 3 ประเด็นสำคัญ
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {explanation.takeaways.map((takeaway, idx) => (
                    <div key={idx} className="p-5 border-2 border-[#111418] bg-white shadow-[4px_4px_0px_0px_rgba(17,20,24,1)] relative rounded-none">
                      <span className="font-mono text-[#FF5A1F] text-xs absolute top-4 right-4 font-bold">
                        0{idx + 1}
                      </span>
                      <p className="font-sans text-sm text-[#111418]/80 leading-relaxed pt-2 font-bold">
                        {takeaway}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Further Action */}
              {explanation.furtherReading && (
                <div className="border-2 border-[#111418] p-4 bg-[#F5F7FA] shadow-[2px_2px_0px_0px_rgba(17,20,24,1)]">
                  <span className="font-mono text-[9px] text-[#111418]/60 tracking-wider uppercase block mb-1 font-bold">
                    NEXT STUDY STEP / ลุยแนวคิดนี้ต่อยังไงดี
                  </span>
                  <p className="font-sans text-sm text-[#111418] font-bold">
                    {explanation.furtherReading}
                  </p>
                </div>
              )}

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
