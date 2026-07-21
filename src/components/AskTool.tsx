import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';

interface AskToolProps {
  seedText: string;
  faculty: string;
  year: string;
}

const SUGGESTED_QUESTIONS = [
  'ยืมหนังสือหอสมุดกลาง มข. ได้กี่วัน ค่าปรับเท่าไหร่?',
  'รถ KST Shuttle Bus สายไหนวิ่งผ่านวิทยาลัยการคอมพิวเตอร์/วิศวะ บ้าง?',
  'ขอทุนการศึกษา มข. ต้องทำอย่างไร ติดต่อหน่วยงานไหน?',
  'ลืมรหัสผ่านเข้าระบบ reg.kku.ac.th หรือลงทะเบียนเรียนไม่ทัน ต้องติดต่อใคร?',
];

export default function AskTool({ seedText, faculty, year }: AskToolProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentResponse, setCurrentResponse] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const hasTriggeredSeed = useRef(false);

  // Automatically submit query if seedText is provided upon view mount
  useEffect(() => {
    if (seedText.trim() && !hasTriggeredSeed.current) {
      hasTriggeredSeed.current = true;
      submitQuestion(seedText);
    }
  }, [seedText]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentResponse]);

  const submitQuestion = async (questionText: string) => {
    if (!questionText.trim() || loading) return;
    setLoading(true);
    setError(null);
    setCurrentResponse('');

    const newMessages = [...messages, { role: 'user', text: questionText } as ChatMessage];
    setMessages(newMessages);
    setInputValue('');

    try {
      const response = await fetch('/api/ask/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          faculty,
          year,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || 'Failed to connect to stream.');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No stream response from server');
      }

      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let textAccumulator = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          if (trimmed.startsWith('data: ')) {
            const dataStr = trimmed.slice(6).trim();
            if (dataStr === '[DONE]') {
              break;
            }
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.error) {
                throw new Error(parsed.error);
              }
              if (parsed.text) {
                textAccumulator += parsed.text;
                setCurrentResponse(textAccumulator);
              }
            } catch (err) {
              // ignore json parse error on fragmented buffers
            }
          }
        }
      }

      // Add the final assistant response to the messages list
      if (textAccumulator) {
        setMessages((prev) => [...prev, { role: 'model', text: textAccumulator }]);
      }
      setCurrentResponse('');

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'เกิดปัญหาในการดึงคำตอบจาก AI');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(inputValue);
  };

  const handleClear = () => {
    setMessages([]);
    setCurrentResponse('');
    setError(null);
    setInputValue('');
    hasTriggeredSeed.current = false;
  };

  return (
    <div className="py-8 bg-white text-[#111418] font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Context / Intro */}
        <div className="lg:col-span-4 space-y-5">
          <div>
            <span className="block font-mono text-xs text-[#FF5A1F] font-bold uppercase tracking-widest mb-1">
              02 / ASK
            </span>
            <div className="flex items-baseline space-x-3">
              <span className="font-display text-5xl font-black text-[#FF5A1F] select-none leading-none">02</span>
              <h3 className="font-display text-3xl font-black tracking-tight uppercase leading-none text-[#111418]">
                Ask KKU
              </h3>
            </div>
          </div>
          <p className="font-sans text-sm text-[#111418]/80 leading-relaxed">
            มีปัญหากับสวัสดิการ มหาลัย เรื่องทุน สุขภาพกาย สุขภาพจิต การยืมคืนหนังสือ การเดินทางใน มข. 
            หรือขั้นตอนลงทะเบียนเรียน? ถามตรงนี้ได้ทันที โมเดล AI จะให้คำแนะนำที่เป็นมิตรและเข้าใจง่าย
          </p>

          <div className="pt-2">
            <button
              onClick={handleClear}
              className="px-6 py-2.5 border-2 border-[#111418] text-[#111418] hover:bg-[#111418] hover:text-white transition-all font-mono text-xs font-bold uppercase cursor-pointer"
            >
              CLEAR CHAT HISTORY ×
            </button>
          </div>
        </div>

        {/* Right Column: Chat Stream Interface */}
        <div className="lg:col-span-8 flex flex-col h-[520px] border-2 border-[#111418] bg-[#F5F7FA] shadow-[4px_4px_0px_0px_rgba(17,20,24,1)] overflow-hidden">
          
          {/* Chat Messages Log */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.length === 0 && !currentResponse && !loading && (
              <div className="h-full flex flex-col justify-center items-center text-center p-4 space-y-5">
                <span className="font-mono text-xs text-[#1B5CFF] uppercase tracking-wider font-bold">
                  WORKSPACE INITIATED / เริ่มบทสนทนาใหม่
                </span>
                <p className="text-sm font-sans font-bold text-[#111418]/60 max-w-sm">
                  พิมพ์คำถามเกี่ยวกับชีวิตมหาลัย คณะ อาคารเรียน หรือใช้คำถามแนะนำด่วนด้านล่างนี้:
                </p>
                
                {/* Suggested Chips */}
                <div className="flex flex-wrap gap-2 justify-center max-w-md">
                  {SUGGESTED_QUESTIONS.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => submitQuestion(q)}
                      className="px-4 py-2 border-2 border-[#111418] bg-white hover:bg-[#1B5CFF] hover:text-white transition-all font-sans text-xs text-left font-bold rounded-none cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Chat list */}
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] border-2 border-[#111418] p-4 shadow-[2px_2px_0px_0px_rgba(17,20,24,1)] ${
                  m.role === 'user'
                    ? 'bg-[#1B5CFF] text-white'
                    : 'bg-white text-[#111418]'
                }`}>
                  <span className={`block font-mono text-[9px] uppercase font-bold tracking-wider mb-1.5 ${
                    m.role === 'user' ? 'text-white/70' : 'text-[#FF5A1F]'
                  }`}>
                    {m.role === 'user' ? 'STUDENT QUESTION / คำถาม' : 'KKU NEXT SENIOR / รุ่นพี่แนะนำ'}
                  </span>
                  <p className="font-sans text-sm font-bold whitespace-pre-wrap leading-relaxed">
                    {m.text}
                  </p>
                </div>
              </div>
            ))}

            {/* Current Stream Response */}
            {currentResponse && (
              <div className="flex justify-start">
                <div className="max-w-[85%] border-2 border-[#111418] p-4 bg-white text-[#111418] shadow-[2px_2px_0px_0px_rgba(17,20,24,1)]">
                  <span className="block font-mono text-[9px] uppercase text-[#FF5A1F] font-bold tracking-wider mb-1.5">
                    KKU NEXT SENIOR / กำลังแนะนำ...
                  </span>
                  <p className="font-sans text-sm font-bold whitespace-pre-wrap leading-relaxed">
                    {currentResponse}
                  </p>
                </div>
              </div>
            )}

            {/* Loader */}
            {loading && !currentResponse && (
              <div className="flex justify-start">
                <div className="max-w-[85%] border-2 border-[#111418] p-4 bg-white text-[#111418] shadow-[2px_2px_0px_0px_rgba(17,20,24,1)] animate-pulse">
                  <span className="block font-mono text-[9px] uppercase text-[#FF5A1F] font-bold tracking-wider mb-1.5">
                    CONNECTING ENGINE / กำลังระลึกข้อมูล...
                  </span>
                  <div className="h-4 bg-[#F5F7FA] w-32 rounded mb-2"></div>
                  <div className="h-4 bg-[#F5F7FA] w-48 rounded"></div>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="border-2 border-[#FF5A1F] p-4 bg-[#FF5A1F]/5 text-[#111418]">
                <span className="block font-mono text-[10px] font-bold text-[#FF5A1F] uppercase tracking-wider mb-1">
                  CONNECTION BROKEN / ข้อผิดพลาด
                </span>
                <p className="text-xs font-sans font-bold">{error}</p>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* Form Area */}
          <form onSubmit={handleSubmit} className="border-t-2 border-[#111418] flex bg-white">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={loading}
              placeholder="พิมพ์สิ่งที่ต้องการถามเกี่ยวกับชีวิตใน มข. ตรงนี้..."
              className="flex-1 px-5 py-4 text-sm font-bold text-[#111418] bg-transparent outline-none placeholder-[#111418]/40"
            />
            <button
              type="submit"
              disabled={loading || !inputValue.trim()}
              className="px-6 py-4 bg-[#1B5CFF] text-white border-l-2 border-[#111418] font-mono text-xs tracking-wider uppercase font-black hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              SEND ↵
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
