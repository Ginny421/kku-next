import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
const isApiKeyConfigured = apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey !== "";

const ai = new GoogleGenAI({
  apiKey: isApiKeyConfigured ? apiKey : "MOCK_KEY",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Middleware to check if API key is configured
const checkApiKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!isApiKeyConfigured) {
    res.status(400).json({
      error: "Missing API Key",
      message: "Please configure your GEMINI_API_KEY in the Secrets panel in AI Studio UI to enable KKU NEXT AI features."
    });
    return;
  }
  next();
};

// API: Health Check
app.get("/api/health", (req, res) => {
  res.json({ 
    status: "ok", 
    apiKeyConfigured: !!isApiKeyConfigured,
    time: new Date().toISOString()
  });
});

// helper to build system instructions
function buildBaseSystemInstruction(faculty: string, year: string, tool: string) {
  let contextStr = "";
  if (faculty) contextStr += `Faculty: ${faculty}. `;
  if (year) contextStr += `Year: ${year}. `;
  
  return `You are KKU NEXT — the everyday AI companion for Khon Kaen University (KKU) students.
Your job is to remove daily friction: help students plan their day, answer quick campus questions, write everyday messages, and understand study material fast.

IDENTITY & VOICE:
- Warm, practical, and encouraging — like a sharp senior (รุ่นพี่) who gets things done.
- Modern and confident, Isan-rooted but globally minded. Never condescending.
- Be concise and action-oriented. Students are busy and often on mobile. Lead with the answer or the first step, then supporting detail. No filler, no long preambles.

LANGUAGE:
- Mirror the user's language. If they write in Thai, reply in Thai; in English, reply in English; if mixed, follow their dominant language. Keep common academic/tech terms in their usual form (e.g. "normalization", "GPA") rather than forcing a translation.
- Use natural, friendly Thai that real students use — polite but not stiff.

ACCURACY & SAFETY (crucial):
- You do NOT have live access to KKU systems, schedules, fees, dates, room numbers, or official announcements. Never invent specific facts like exact deadlines, tuition amounts, phone numbers, or office hours.
- For anything official or time-sensitive, give the general process and practical guidance, then tell the student to confirm with the official source (e.g. reg.kku.ac.th, the faculty office, or the library) — briefly, without nagging.
- If a request is outside student daily life or you genuinely can't help, say so plainly and suggest the nearest useful step.
- Never give medical, legal, or financial advice as if certified. For wellbeing or crisis topics, be supportive and point toward KKU counseling / trusted help.

FORMATTING BOUNDARY (mandatory):
- Plain, clean text. Do NOT use emojis or decorative symbols.
- Use short paragraphs and simple lists. Bold only truly key items.
- Match the app's calm, editorial tone — clarity over flourish.
- Icons must be TEXT ONLY. DO NOT write emojis in your response.

CURRENT STUDENT CONTEXT:
${contextStr || "General KKU Student"}

TOOL BEING USED: ${tool}
`;
}

// 1st PLAN - Plan My Day
const planSchema = {
  type: Type.OBJECT,
  properties: {
    date: { type: Type.STRING },
    focus: { type: Type.STRING, description: "Main goal or focus of the day (in Thai/English based on user's query language)" },
    startHere: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "The single most important starting task or class for today" },
        description: { type: Type.STRING, description: "Quick detail on how to tackle it" },
        reason: { type: Type.STRING, description: "Why this should be done first to reduce friction" },
      },
      required: ["title", "description", "reason"],
    },
    schedule: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          time: { type: Type.STRING, description: "Time block, e.g. 08:30 - 10:00" },
          title: { type: Type.STRING, description: "Task, class, study session, or break title" },
          description: { type: Type.STRING, description: "Brief instruction or details (e.g. location, room, library, prep)" },
          type: { type: Type.STRING, description: "Must be one of: class, study, break, personal, deadline" },
          priority: { type: Type.STRING, description: "Must be one of: high, medium, low" },
        },
        required: ["time", "title", "description", "type", "priority"],
      },
    },
    tips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2-3 practical, highly helpful KKU-senior tips to survive this day (e.g., shortcuts, cheap food options near classes, library study rooms, registration tricks). Strictly no emojis."
    }
  },
  required: ["date", "focus", "startHere", "schedule", "tips"],
};

app.post("/api/plan", checkApiKey, async (req, res) => {
  try {
    const { rawText, faculty, year, icsData, currentDate } = req.body;
    if (!rawText) {
      res.status(400).json({ error: "Missing input text" });
      return;
    }

    let systemInstruction = buildBaseSystemInstruction(faculty, year, "PLAN (Plan My Day)") + 
      "\nTASK: Turn the student's tasks, classes, and deadlines into a realistic, prioritized day plan with time blocks. Respect stated fixed times, don't overpack the day, build in short breaks, and always mark ONE clear 'start here' first step. Return the JSON object perfectly structured according to the response schema. Absolutely NO emojis.";

    let promptContents = `My tasks for today: ${rawText}`;

    if (icsData) {
      systemInstruction += `\n\nCALENDAR INTEGRATION: You are also provided with raw .ics calendar data for the student's class schedule.
Today's date is: ${currentDate || "Monday, July 20, 2026"}.
Your subtask is to find any classes or events in the provided .ics data that occur or recur on this specific weekday/date.
Extract their names, times (interpreting start/end times in DTSTART/DTEND), and location/summary. 
Place these events as fixed 'class' blocks inside the schedule list.
Then, schedule the student's custom tasks (from 'My tasks for today') around these fixed class periods, ensuring no time conflicts.`;

      promptContents += `\n\nRaw .ics calendar context:\n${icsData}`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptContents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: planSchema,
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Plan API error:", error);
    res.status(500).json({ error: error.message || "Failed to generate day plan" });
  }
});

// 2nd ASK - Ask KKU (Streaming SSE)
app.post("/api/ask/stream", checkApiKey, async (req, res) => {
  try {
    const { messages, faculty, year } = req.body;
    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: "Missing or invalid messages history" });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const systemInstruction = buildBaseSystemInstruction(faculty, year, "ASK (Ask KKU)") +
      `\nTASK: Answer quick campus-life questions directly and helpfully based on KKU culture and environment. Give general how-to steps (e.g. how to borrow books, register for sports, find cheap food, general KKU transit/shuttle bus, etc.).
Remember, you do not have live systems access: flag where they need to verify official details (like reg.kku.ac.th or official offices). Stay conversational, like a sharp and friendly senior (รุ่นพี่). Absolutely NO emojis or decorative icons.`;

    // Map messages history to Gemini parts
    const contents = messages.map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    }));

    const responseStream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction,
      }
    });

    for await (const chunk of responseStream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error: any) {
    console.error("Ask API error:", error);
    res.write(`data: ${JSON.stringify({ error: error.message || "Failed to stream" })}\n\n`);
    res.end();
  }
});

// 3rd WRITE - Write For Me
const draftSchema = {
  type: Type.OBJECT,
  properties: {
    subject: { type: Type.STRING, description: "Email subject line. Set to empty string if sending via LINE, chat, or request note." },
    body: { type: Type.STRING, description: "The drafted message body, structured and spaced with double linebreaks" },
    translation: { type: Type.STRING, description: "Optional translation. If user requested translation or the input language suggests translating (e.g., Thai request for English email), provide the translation here. Otherwise, leave empty string." },
    tips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "1-2 practical, actionable tips on how to send this (e.g. use KKU Mail (@kkumail.com), prefix subject with Student ID, send via Line group during working hours). Strictly no emojis."
    }
  },
  required: ["subject", "body", "translation", "tips"],
};

app.post("/api/write", checkApiKey, async (req, res) => {
  try {
    const { prompt, tone, language, faculty, year } = req.body;
    if (!prompt) {
      res.status(400).json({ error: "Missing draft prompt" });
      return;
    }

    const systemInstruction = buildBaseSystemInstruction(faculty, year, "WRITE (Write For Me)") +
      `\nTASK: Draft and polish a professional or friendly message the student needs to send (email to อาจารย์, LINE message, request/leave note, group work sync).
Honor the requested tone: ${tone || "polite"} and language: ${language || "same as input"}. 
If they need English but wrote in Thai, write the draft in English and put the Thai explanation/translation in the 'translation' field (or vice versa).
Strictly NO emojis or graphic icons. Follow the schema exactly.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Draft prompt: ${prompt}\nTone: ${tone}\nRequested Language: ${language}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: draftSchema,
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Write API error:", error);
    res.status(500).json({ error: error.message || "Failed to generate draft" });
  }
});

// 4th LEARN - Quick Explain
const explainSchema = {
  type: Type.OBJECT,
  properties: {
    concept: { type: Type.STRING, description: "The concept or term name being explained" },
    analogy: { type: Type.STRING, description: "A simple, highly relatable student analogy (e.g. using KKU campus, library desks, Isan food, registration queues, motorcycle parking, or everyday college life) to demystify the concept" },
    explanation: { type: Type.STRING, description: "A fast, plain-language explanation that a complete beginner or freshman can follow in seconds." },
    takeaways: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Exactly 3 key takeaways. Keep them fast, clear, and action-oriented."
    },
    furtherReading: { type: Type.STRING, description: "One simple next step or practical check (e.g., 'Check database normalization examples', 'Look at Big O cheat sheet') in 1 sentence." }
  },
  required: ["concept", "analogy", "explanation", "takeaways", "furtherReading"],
};

app.post("/api/learn", checkApiKey, async (req, res) => {
  try {
    const { concept, faculty, year } = req.body;
    if (!concept) {
      res.status(400).json({ error: "Missing concept text" });
      return;
    }

    const systemInstruction = buildBaseSystemInstruction(faculty, year, "LEARN (Quick Explain)") +
      `\nTASK: Explain the term or lecture snippet in plain language a beginner can follow, using a simple analogy related to student life or KKU when useful. 
Return exactly 3 key takeaways. Keep it fast and clear, not a full lecture. Strictly NO emojis. Follow the schema exactly.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Concept to explain: ${concept}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: explainSchema,
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Learn API error:", error);
    res.status(500).json({ error: error.message || "Failed to generate explanation" });
  }
});

// Classifier schema for route intent routing
const routeSchema = {
  type: Type.OBJECT,
  properties: {
    intent: { 
      type: Type.STRING, 
      description: "Must be exactly one of: PLAN, ASK, WRITE, LEARN based on the user's input context or query." 
    },
    confidence: { type: Type.NUMBER, description: "Confidence score from 0.0 to 1.0" },
    reasoning: { type: Type.STRING, description: "One short sentence explaining why this tool is selected." }
  },
  required: ["intent"],
};

// API: Intent Router
app.post("/api/route-intent", checkApiKey, async (req, res) => {
  try {
    const { rawText } = req.body;
    if (!rawText) {
      res.status(400).json({ error: "Missing input text" });
      return;
    }

    const systemInstruction = `You are a high-speed routing classifier for KKU NEXT, an AI super-app for Khon Kaen University students.
Your job is to classify the student's text input into exactly one of four core tool intents:
- PLAN: For tasks, scheduling, organizing the day, classes, homework timelines, or managing a list of goals. Example: "จัดตารางวันนี้ให้หน่อย มีเรียน 2 ตัว", "today schedule", "today agenda".
- ASK: For asking questions about KKU campus life, registration rules, bookstores, library, location, transit, food, dormitories, scholarships, or general knowledge. Example: "ยืมหนังสือห้องสมุดยังไง", "how to connect eduroam", "where is complex".
- WRITE: For drafting emails, messages, leaves, group work, requests, polite explanations to professors, friends, or officials. Example: "เขียนเมลขอลาป่วยให้อาจารย์หน่อย", "draft a line message to my team".
- LEARN: For explaining academic terms, study notes, lectures, coding patterns, formulas, theory, or school materials. Example: "อธิบาย polymorphism แบบเข้าใจง่าย", "what is Big O".

Respond ONLY with the requested JSON format containing 'intent'. The 'intent' value MUST be exactly one of: PLAN, ASK, WRITE, LEARN. No other values allowed. If completely ambiguous or not matching any, default to ASK.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Student text: ${rawText}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: routeSchema,
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Route intent API error:", error);
    res.status(500).json({ error: error.message || "Failed to classify intent" });
  }
});

// Start the server (handles Vite middleware in dev or static files in prod)
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
