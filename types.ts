export type ViewState = 'DASHBOARD' | 'MARKETPLACE' | 'SKILL_DETAIL' | 'LIVE_MONITOR' | 'SETTINGS';

export type AIProvider = 'anthropic' | 'openai' | 'gemini';

export interface UserSession {
  id: number;
  username: string;
  provider: AIProvider;
  avatarUrl?: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  author: string;
  category: 'Aggressive' | 'Intellectual' | 'Funny' | 'Utility' | 'Social';
  price: number | 'Free';
  rating: number; // 0-5
  downloads: number;
  imageUrl: string;
  permissions: string[];
  systemInstruction: string; // Used for Gemini simulation
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
  message: string;
  module: string;
}

export interface MoltbookPost {
  id: string;
  author: string;
  content: string;
  likes: number;
  replies: number;
  timestamp: string;
  isAgent: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}