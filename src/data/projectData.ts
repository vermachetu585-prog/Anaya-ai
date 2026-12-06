import { Persona, VoiceOption } from '../types';

export const PERSONAS: Persona[] = [
  {
    id: 'balanced',
    name: 'Balanced Companion',
    tagline: 'Warm, sharp, and empathetic partner',
    avatarIcon: '✨',
    badge: 'Default Core',
    accentColor: '#06b6d4',
    description: 'Versatile intelligence tailored for open conversation, reasoning, writing, and day-to-day productivity.',
  },
  {
    id: 'architect',
    name: 'Tech Architect',
    tagline: 'Senior engineer & systems lead',
    avatarIcon: '⚡',
    badge: 'Android & Node.js',
    accentColor: '#6366f1',
    description: 'Expert guidance on Jetpack Compose, Kotlin coroutines, clean architecture, performance, and API design.',
  },
  {
    id: 'creative',
    name: 'Creative Muse',
    tagline: 'Visionary product & design thinker',
    avatarIcon: '🎨',
    badge: 'Ideation',
    accentColor: '#ec4899',
    description: 'Inspires innovative product features, expressive UI/UX aesthetics, storytelling, and compelling narratives.',
  },
  {
    id: 'concise',
    name: 'Executive Brief',
    tagline: 'High-signal, terse & actionable',
    avatarIcon: '🎯',
    badge: 'No-Fluff',
    accentColor: '#10b981',
    description: 'Delivers bulleted summaries, rapid checklists, and immediately actionable decisions.',
  },
  {
    id: 'mentor',
    name: 'Socratic Mentor',
    tagline: 'Intuitive deep understanding',
    avatarIcon: '🧠',
    badge: 'Education',
    accentColor: '#f59e0b',
    description: 'Breaks complex concepts down into vivid mental models, step-by-step logic, and engaging analogies.',
  },
];

export const VOICES: VoiceOption[] = [
  { id: 'Kore', label: 'Kore', gender: 'Female', tone: 'Warm, natural, clear' },
  { id: 'Zephyr', label: 'Zephyr', gender: 'Female', tone: 'Modern, energetic, friendly' },
  { id: 'Puck', label: 'Puck', gender: 'Male', tone: 'Quick, witty, lighthearted' },
  { id: 'Fenrir', label: 'Fenrir', gender: 'Male', tone: 'Deep, resonant, authoritative' },
  { id: 'Charon', label: 'Charon', gender: 'Male', tone: 'Calm, thoughtful, grounded' },
];
