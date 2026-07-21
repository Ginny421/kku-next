import React, { useState, useEffect } from 'react';
import { DraftResponse } from '../types';

interface WriteToolProps {
  seedText: string;
  faculty: string;
  year: string;
}

const TONES = [
  { value: 'polite', label: 'POLITE (สุภาพ/ถึงอาจารย์)' },
  { value: 'formal', label: 'FORMAL (เป็นทางการ/เอกสาร)' },
  { value: 'friendly', label: 'FRIENDLY (เป็นกันเอง/เพื่อนร่วมงาน)' },
];

const LANGUAGES = [
  { value: 'thai', label: 'THAI ONLY' },
  { value: 'english', label: 'ENGLISH ONLY' },
  { value: 'bilingual', label: 'BILINGUAL (THAI + ENG)' },
];

export default function WriteTool({ seedText, faculty, year }: WriteToolProps) {
  const [promptText, setPromptText] = useState(seedText);
  const [recipient, setRecipient] = useState('');
  const [tone, setTone] = useState('polite');
  const [language, setLanguage] = useState('thai');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftResponse | null>(null);
  
  const [copiedBody, setCopiedBody] = useState(false);
  const [copiedTranslation, setCopiedTranslation] = useState(false);

  // Automatically execute if seedText is provided upon view mount
  useEffect(() => {
    if (seedText.trim()) {
      setPromptText(seedText);
      generateDraft(seedText, recipient, tone, language);
    } else {
      setDraft(null);
    }
  }, [seedText]);

  const generateDraft = async (pText: string, recText: string, tVal: string, lVal: string) => {
    if (!pText.trim()) return;
    setLoading(true);
    setError(null);
    setDraft(null);
    setCopiedBody(false);
    setCopiedTranslation(false);

    // Combine prompt and recipient for clear Gemini instruction
    const fullPrompt = recText.trim() 
      ? `เขียนหา: ${recText.trim()} โดยระบุว่า: ${pText.trim()}`
      : pText.trim();

    try {
      const response = await fetch('/api/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: fullPrompt,
          tone: tVal,
          language: lVal,
          faculty,
          year,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || 'Failed to generate draft.');
      }

      const data = await response.json();
      setDraft(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'เกิดข้อผิดพลาดในการสร้างร่างข้อความ โปรดลองอีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  const handleRun = () => {
    if (!promptText.trim()) {
      setError('โปรดระบุรายละเอียดเรื่องที่ต้องการเขียนก่อน');
      return;
    }
    generateDraft(promptText, recipient, tone, language);
  };

  const copyToClipboard = (text: string, type: 'body' | 'trans') => {
    navigator.clipboard.writeText(text);
    if (type === 'body') {
      setCopiedBody(true);
      setTimeout(() => setCopiedBody(false), 2000);
    } else {
      setCopiedTranslation(true);
      setTimeout(() => setCopiedTranslation(false), 2000);
    }
  };

  return (
    <div className="py-8 bg-white text-[#111418] font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Description & Inputs */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <span className="block font-mono text-xs text-[#FF5A1F] font-bold uppercase tracking-widest mb-1">
              03 / WRITE
            </span>
            <div className="flex items-baseline space-x-3">
              <span className="font-display text-5xl font-black text-[#FF5A1F] select-none leading-none">03</span>
              <h3 className="font-display text-3xl font-black tracking-tight uppercase leading-none text-[#111418]">
                Write For Me
              </h3>
            </div>
          </div>
          <p className="font-sans text-sm text-[#111418]/80 leading-relaxed">
            ร่างจดหมายหาอาจารย์ ลาป่วย ลากิจ ทวงคะแนนสอบ หรือเขียนคุยงานกลุ่มใน LINE 
            ได้อย่างถูกต้อง ถูกหลักสวัสดิการและโทนเสียงที่ต้องการ
          </p>

          <div className="space-y-4 pt-2">
            {/* Input 1: What to write */}
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] text-[#1B5CFF] tracking-wider uppercase font-bold">
                What to say / รายละเอียดเรื่องที่จะบอก
              </label>
              <div className="border-2 border-[#111418] p-3 bg-white">
                <textarea
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  placeholder="เช่น ขอลาป่วยเนื่องจากเป็นไข้หวัดใหญ่, ทวงคะแนนสรุปงานกลุ่มวิชา Database, ขอคำแนะนำหัวข้อวิจัย"
                  className="w-full text-sm font-bold bg-transparent outline-none placeholder-[#111418]/30 text-[#111418] resize-none min-h-[80px]"
                />
              </div>
            </div>

            {/* Input 2: To Whom */}
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] text-[#1B5CFF] tracking-wider uppercase font-bold">
                To whom / ผู้รับข้อความ (ระบุหรือไม่ก็ได้)
              </label>
              <div className="border-2 border-[#111418] p-3 bg-white">
                <input
                  type="text"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="เช่น อาจารย์สมเกียรติ, เพื่อนเซกเดียวกัน, หัวหน้าภาค"
                  className="w-full text-sm font-bold bg-transparent outline-none placeholder-[#111418]/30 text-[#111418]"
                />
              </div>
            </div>

            {/* Input 3: Tone Selector */}
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] text-[#1B5CFF] tracking-wider uppercase font-bold">
                Tone / โทนเสียงที่อยากใช้
              </label>
              <div className="grid grid-cols-3 gap-2">
                {TONES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setTone(t.value)}
                    className={`px-2 py-2 text-[10px] font-mono tracking-tighter uppercase font-bold border-2 border-[#111418] transition-all cursor-pointer ${
                      tone === t.value 
                        ? 'bg-[#FF5A1F] text-white shadow-none translate-x-0.5 translate-y-0.5' 
                        : 'bg-white text-[#111418] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    {t.value}
                  </button>
                ))}
              </div>
            </div>

            {/* Input 4: Language Selector */}
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] text-[#1B5CFF] tracking-wider uppercase font-bold">
                Language / ภาษา
              </label>
              <div className="grid grid-cols-3 gap-2">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    onClick={() => setLanguage(l.value)}
                    className={`px-2 py-2 text-[10px] font-mono tracking-tighter uppercase font-bold border-2 border-[#111418] transition-all cursor-pointer ${
                      language === l.value 
                        ? 'bg-[#1B5CFF] text-white shadow-none translate-x-0.5 translate-y-0.5' 
                        : 'bg-white text-[#111418] hover:bg-[#F5F7FA]'
                    }`}
                  >
                    {l.value}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={loading}
                onClick={handleRun}
                className="w-full px-8 py-4 bg-[#FF5A1F] text-white font-mono text-xs tracking-widest uppercase hover:bg-orange-600 border-2 border-[#111418] shadow-[4px_4px_0px_0px_rgba(17,20,24,1)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? 'GENERATING DRAFT · · ·' : 'GENERATE MESSAGES ↳'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Output Results */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Default view when no draft is loaded */}
          {!loading && !error && !draft && (
            <div className="h-full border-2 border-dashed border-[#111418]/30 flex flex-col items-center justify-center p-8 text-center min-h-[300px] bg-[#F5F7FA]">
              <span className="font-mono text-xs text-[#1B5CFF] uppercase tracking-wider font-bold block mb-2">
                Draft Status / รอการป้อนข้อมูล
              </span>
              <p className="text-sm font-sans font-bold text-[#111418]/60 max-w-sm">
                เขียนรายละเอียดที่ต้องการบอกและผู้รับด้านซ้าย จากนั้นกดปุ่มร่างจดหมายเพื่อสร้างทันที
              </p>
            </div>
          )}

          {/* Loading view */}
          {loading && (
            <div className="space-y-6 animate-pulse pt-4">
              <div className="h-6 bg-[#F5F7FA] w-1/3 border-2 border-[#111418]"></div>
              <div className="p-8 border-2 border-[#111418] bg-[#F5F7FA] space-y-4">
                <div className="h-8 bg-white w-2/3"></div>
                <div className="h-4 bg-white w-full"></div>
                <div className="h-4 bg-white w-5/6"></div>
              </div>
            </div>
          )}

          {/* Error View */}
          {error && (
            <div className="border-2 border-[#FF5A1F] p-6 bg-brand-orange/5 text-[#111418] space-y-4 rounded-none">
              <h4 className="font-mono text-xs font-bold text-[#FF5A1F] uppercase">
                DRAFTING ERROR / เกิดข้อผิดพลาด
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

          {/* Generated Draft Outputs */}
          {!loading && !error && draft && (
            <div className="space-y-6">
              
              {/* Core Draft card */}
              <div className="border-2 border-[#111418] bg-white shadow-[4px_4px_0px_0px_rgba(17,20,24,1)]">
                {/* Header */}
                <div className="border-b-2 border-[#111418] px-5 py-4 bg-[#F5F7FA] flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="font-mono text-[10px] text-[#1B5CFF] uppercase tracking-widest font-bold block">
                      DRAFT RESULT / ร่างข้อความสำเร็จ
                    </span>
                    {draft.subject && (
                      <h4 className="font-sans text-xs font-black text-[#111418]">
                        SUBJECT: {draft.subject}
                      </h4>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(draft.body, 'body')}
                    className="px-4 py-2 border-2 border-[#111418] bg-white hover:bg-[#FF5A1F] hover:text-white transition-all font-mono text-[10px] font-black uppercase tracking-wider cursor-pointer"
                  >
                    {copiedBody ? 'COPIED! ✓' : 'COPY DRAFT'}
                  </button>
                </div>
                
                {/* Message Body */}
                <div className="p-6">
                  <p className="font-sans text-sm font-bold text-[#111418] leading-relaxed whitespace-pre-wrap">
                    {draft.body}
                  </p>
                </div>
              </div>

              {/* Translation card if available */}
              {draft.translation && (
                <div className="border-2 border-[#111418] bg-white shadow-[4px_4px_0px_0px_rgba(17,20,24,1)]">
                  {/* Header */}
                  <div className="border-b-2 border-[#111418] px-5 py-4 bg-[#F5F7FA] flex items-center justify-between gap-4">
                    <span className="font-mono text-[10px] text-[#1B5CFF] uppercase tracking-widest font-bold block">
                      TRANSLATION / คำแปลสำหรับอ้างอิง
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(draft.translation || '', 'trans')}
                      className="px-4 py-2 border-2 border-[#111418] bg-white hover:bg-[#FF5A1F] hover:text-white transition-all font-mono text-[10px] font-black uppercase tracking-wider cursor-pointer"
                    >
                      {copiedTranslation ? 'COPIED! ✓' : 'COPY TRANSLATION'}
                    </button>
                  </div>
                  {/* Body */}
                  <div className="p-6">
                    <p className="font-sans text-sm font-bold text-[#111418]/70 leading-relaxed whitespace-pre-wrap">
                      {draft.translation}
                    </p>
                  </div>
                </div>
              )}

              {/* Senior Practical Tips */}
              {draft.tips && draft.tips.length > 0 && (
                <div className="border-2 border-[#111418] p-5 space-y-3 bg-[#F5F7FA] shadow-[3px_3px_0px_0px_rgba(17,20,24,1)]">
                  <span className="font-mono text-xs text-[#FF5A1F] tracking-wider uppercase block font-bold">
                    PRACTICAL ADVISE / เคล็ดลับการส่งเมลหาอาจารย์
                  </span>
                  <ul className="space-y-1.5">
                    {draft.tips.map((tip, idx) => (
                      <li key={idx} className="font-sans text-xs text-[#111418]/80 flex items-start gap-2">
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
