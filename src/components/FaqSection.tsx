import React, { useState } from 'react';

const FAQS = [
  {
    q: 'KKU NEXT มีข้อมูลปฏิทินการศึกษาและระบบเกรดของฉันแบบเรียลไทม์เลยไหม?',
    a: 'ไม่ใช่ชั่วคราว KKU NEXT ไม่มีสิทธิ์เข้าถึงฐานข้อมูลภายในของระบบ reg.kku.ac.th หรือระบบฐานข้อมูลส่วนบุคคลของนักศึกษาโดยตรง คำตอบและคำแนะนำทั้งหมดเกิดจากการประมวลผลของโมเดลภาษาขนาดใหญ่ (Gemini) เพื่อให้แนวทางและคำแนะนำเบื้องต้น โปรดตรวจสอบข้อมูลเป็นทางการกับสำนักบริหารและพัฒนาวิชาการอีกครั้ง',
  },
  {
    q: 'ฉันสามารถใช้พิมพ์ถามเป็นภาษาอังกฤษ หรือคณะเฉพาะกลุ่มได้ไหม?',
    a: 'ได้เลยอย่างแน่นอน KKU NEXT ออกแบบมาเพื่อรองรับทั้งภาษาไทย ภาษาอังกฤษ และภาษาอีสานพื้นถิ่นตามความถนัด รวมถึงคุณสามารถสลับคณะหรือชั้นปีได้จากเมนูด้านบน เพื่อให้ข้อมูลที่ AI แนะนำมีความเจาะจงและตรงกับบริบทของคณะคุณมากยิ่งขึ้น',
  },
  {
    q: 'คำแนะนำการร่างข้อความในส่วน WRITE ปลอดภัยสำหรับส่งให้อาจารย์จริงหรือไม่?',
    a: 'ปลอดภัยสูง โทนเสียง POLITE ของเราถูกปรับแต่งขึ้นตามรูปแบบการเขียนจดหมายและส่งข้อความหาคณาจารย์ในวัฒนธรรมการศึกษาของ มข. โดยเฉพาะ มั่นใจได้ว่าสุภาพ ถูกกาลเทศะ และเรายังเสริมทริกพิเศษ เช่น แนะนำให้ส่งผ่าน KKUMail เพื่อเพิ่มความน่าเชื่อถือด้วย',
  },
  {
    q: 'ข้อมูลคำศัพท์ในส่วน LEARN มีความถูกต้องทางวิชาการแค่ไหน?',
    a: 'ระบบใช้งานโมเดล Gemini 2.5/3.5 ที่มีความเชี่ยวชาญด้านวิชาการและเทคโนโลยีสูง อย่างไรก็ตาม สรุปย่อและการเปรียบเปรยออกแบบมาเพื่อ "ช่วยสร้างความเข้าใจเริ่มต้น (Conceptualize)" ไม่แนะนำให้ใช้อ้างอิงในงานวิจัยเชิงลึกโดยไม่มีการตรวจสอบแหล่งที่มาเพิ่มเติม',
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="faq" className="py-20 bg-white border-b-2 border-brand-text scroll-mt-16">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Header */}
          <div className="lg:col-span-4 space-y-4">
            <span className="block font-mono text-[11px] text-[#FF5A1F] font-bold uppercase tracking-widest mb-1">
              08 / FAQ
            </span>
            <div className="flex items-baseline space-x-3">
              <span className="font-display text-5xl font-extrabold text-[#FF5A1F] select-none leading-none">08</span>
              <h3 className="font-display text-3xl font-black tracking-tight text-brand-text uppercase leading-none">
                FAQs
              </h3>
            </div>
            <p className="font-sans text-sm text-brand-text/80 leading-relaxed">
              ไขข้อสงสัยเบื้องต้นเกี่ยวกับการทำงานและขอบเขตความปลอดภัยของระบบเพื่อนเรียนอัจฉริยะ KKU NEXT
            </p>
          </div>

          {/* Accordion List */}
          <div className="lg:col-span-8 divide-y-2 divide-[#111418] border-y-2 border-[#111418]">
            {FAQS.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={idx} className="py-5">
                  <button
                    type="button"
                    onClick={() => toggle(idx)}
                    className="w-full flex justify-between items-center text-left py-2 group focus:outline-none"
                  >
                    <span className="font-sans text-base sm:text-lg font-black text-brand-text group-hover:text-[#1B5CFF] transition-all pr-6">
                      {faq.q}
                    </span>
                    <span className="font-mono text-xl font-black text-[#FF5A1F] select-none">
                      {isOpen ? '×' : '+'}
                    </span>
                  </button>
                  
                  {isOpen && (
                    <div className="mt-4 p-5 bg-[#F5F7FA] border-2 border-[#111418] shadow-[2px_2px_0px_0px_rgba(17,20,24,1)] text-brand-text font-bold text-sm sm:text-base leading-relaxed rounded-none">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      </div>
    </section>
  );
}
