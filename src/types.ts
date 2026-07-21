export interface TimeBlock {
  time: string;
  title: string;
  description: string;
  type: 'class' | 'study' | 'break' | 'personal' | 'deadline';
  priority: 'high' | 'medium' | 'low';
}

export interface DayPlan {
  date: string;
  focus: string;
  startHere: {
    title: string;
    description: string;
    reason: string;
  };
  schedule: TimeBlock[];
  tips: string[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface DraftResponse {
  subject?: string;
  body: string;
  translation?: string;
  tips: string[];
}

export interface ExplanationResponse {
  concept: string;
  analogy: string;
  explanation: string;
  takeaways: string[];
  furtherReading?: string;
}

export interface StudentContext {
  faculty: string;
  year: string;
  customText: string;
}
