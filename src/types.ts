export type PersonaId = 'balanced' | 'architect' | 'creative' | 'concise' | 'mentor';

export interface Persona {
  id: PersonaId;
  name: string;
  tagline: string;
  avatarIcon: string;
  badge: string;
  accentColor: string;
  description: string;
}

export type VoiceId = 'Kore' | 'Zephyr' | 'Puck' | 'Fenrir' | 'Charon';

export interface VoiceOption {
  id: VoiceId;
  label: string;
  gender: 'Female' | 'Male';
  tone: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  image?: {
    dataUrl: string;
    mimeType: string;
  };
  audioWav?: string; // base64
  isStreaming?: boolean;
}

export interface ProjectFileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  content?: string;
  children?: ProjectFileNode[];
}
