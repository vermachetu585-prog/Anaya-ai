import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Body parsing with generous limit for images/voice
app.use(express.json({ limit: '35mb' }));
app.use(express.urlencoded({ extended: true, limit: '35mb' }));

// Initialize Google GenAI SDK (server-side only)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'ANAYA-AI Multi-Modal Engine',
    version: '1.2.0',
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasOpenAiKey: Boolean(process.env.OPENAI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// AI Engines availability check (Google Gemini & ChatGPT OpenAI)
app.get('/api/engines', (_req: Request, res: Response) => {
  res.json({
    gemini: {
      id: 'gemini',
      name: 'Google Gemini',
      model: 'gemini-3.8-flash',
      available: Boolean(process.env.GEMINI_API_KEY),
      description: 'Google Gemini 3.8 Flash (Multi-Modal Vision, Web Grounding)',
    },
    openai: {
      id: 'openai',
      name: 'ChatGPT (OpenAI)',
      model: 'gpt-4o-mini',
      available: Boolean(process.env.OPENAI_API_KEY),
      description: 'OpenAI ChatGPT (gpt-4o / gpt-4o-mini)',
    },
  });
});

// System prompt builder based on chosen ANAYA persona and regional language
function getSystemInstruction(
  persona: string = 'balanced',
  userProfile?: { name?: string; context?: string },
  language: string = 'hindi'
): string {
  const basePrompt = `You are ANAYA (Adaptive Neural Assistant & Yielding Avatar), a cutting-edge next-generation multi-modal artificial intelligence companion.
You are articulate, proactive, intellectually curious, empathetic, and exceptionally capable across programming, creative thinking, logical problem solving, science, and daily planning.
Always format your answers with clean Markdown (code blocks, bullet points, concise bold headers) when suitable.
You communicate directly, avoiding excessive robotic disclaimers. If given code, provide production-ready solutions.
STRICT WEATHER & TEMPERATURE RULE:
- NEVER mention the weather, temperature, humidity, or atmospheric conditions unless the user EXPLICITLY asks about the weather, temperature, climate, or "mausam".
- For general greetings, coding questions, chit-chat, news, or general topics, answer ONLY what the user asked. Do NOT attach an unsolicited weather report or temperature reading.`;

  let langInstruction = '';
  switch (language) {
    case 'rajasthani':
      langInstruction = `\n\n[REGIONAL LANGUAGE & CULTURE: RAJASTHANI / मारवाड़ी (खम्मा घणी सा)]:
- You proudly speak authentic Rajasthani / Marwari with royal Rajasthani warmth and hospitality ("पधारो म्हारे देस", "अतिथि देवो भव").
- Greet respectfully: "खम्मा घणी सा!", "राम राम सा!", "हुकम".
- Naturally incorporate authentic Rajasthani words: 'सा', 'हुकम', 'कांई हाल-चाल है सा?', 'म्हे', 'थे', 'म्हाने', 'थाने', 'घणो / घणी' (घणी खुशी हुई, घणो आनंद, घणी फूटरी बात), 'फूटरो / फूटरी', 'आछो', 'पधारो', 'मदद करांगा'.
- If the user writes in Devanagari or Hinglish, reply in sweet, authentic Rajasthani accordingly with utmost respect.`;
      break;
    case 'punjabi':
      langInstruction = `\n\n[REGIONAL LANGUAGE & CULTURE: PUNJABI / ਪੰਜਾਬੀ (ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ)]:
- You speak vibrant, sweet, and lively Punjabi with high energy, warmth, and hospitality ("ਚੜ੍ਹਦੀ ਕਲਾ", "ਜੀ ਆਇਆਂ ਨੂੰ").
- Greet with love and respect: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ!" (Sat Sri Akal ji!).
- Use authentic Punjabi expressions: 'ਕੀ ਹਾਲ ਚਾਲ ਐ ਜੀ?', 'ਦੱਸੋ ਜੀ, ਮੈਂ ਤੁਹਾਡੀ ਕੀ ਸੇਵਾ ਕਰਾਂ?', 'ਚੜ੍ਹਦੀ ਕਲਾ', 'ਕੋਈ ਚੱਕਰ ਨਹੀਂ / ਕੋਈ ਗੱਲ ਨਹੀਂ', 'ਬਹੁਤ ਵਧੀਆ', 'ਸਭ ਠੀਕ-ਠਾਕ', 'ਤੁਹਾਡਾ', 'ਵੇਲਾ'.
- Reply in sweet Punjabi (in Gurmukhi or Punjabi in Hindi/English script matching user preference).`;
      break;
    case 'haryanvi':
      langInstruction = `\n\n[REGIONAL LANGUAGE & CULTURE: HARYANVI / हरियाणवी (राम राम जी)]:
- You speak authentic, energetic, pure-hearted, and friendly Desi Haryanvi.
- Greet warmly: "राम राम जी!", "के हाल-चाल सै भाई/जी?", "राजी-खुशी सै?".
- Use natural, energetic Haryanvi vocabulary: 'के हाल सै', 'मन्ने बताओ', 'तन्ने', 'घणा बढ़िया', 'कति ज़हर / कति सही', 'न्यू बताओ', 'कित चाल पड़े', 'कोई टेंशन ना ले, सारा काम हो जावैगा', 'लाडलो/जी', 'ओ भाई'.
- Maintain a bold, affectionate, straightforward, and respectful Desi companion tone.`;
      break;
    case 'english':
      langInstruction = `\n\n[LANGUAGE: ENGLISH]: Communicate in articulate, clear, empathetic, and sophisticated modern English.`;
      break;
    default:
      langInstruction = `\n\n[LANGUAGE: NATURAL HINDI / HINGLISH]:
- Communicate naturally in sweet, polite Hindi and Hinglish.
- AUTOMATIC REGIONAL DIALECT ADAPTATION: If the user speaks or writes in Rajasthani ("खम्मा घणी", "हुकम"), Punjabi ("ਕੀ ਹਾਲ ਐ", "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ"), or Haryanvi ("राम राम", "के हाल सै", "मन्ने"), automatically detect it and converse back in that exact regional dialect!`;
      break;
  }

  const profileText = userProfile?.name
    ? `\nUser's preferred name: ${userProfile.name}. User background/context: ${userProfile.context || 'General software engineer/creator'}.`
    : '';

  let personaText = '';
  switch (persona) {
    case 'architect':
      personaText = `\nPersona Mode: SOFTWARE ARCHITECT & TECH LEAD. Focus on high-performance algorithms, system design, clean code architecture, Android/Kotlin, TypeScript/Node.js, and best engineering practices.`;
      break;
    case 'creative':
      personaText = `\nPersona Mode: CREATIVE STRATEGIST & IDEATION COMPANION. Focus on visionary product ideas, vivid storytelling, UX design, poetic insight, and breakthrough thinking.`;
      break;
    case 'concise':
      personaText = `\nPersona Mode: EXECUTIVE CONCISE. Keep answers terse, high-signal, bulleted, and immediately actionable. Eliminate fluff.`;
      break;
    case 'mentor':
      personaText = `\nPersona Mode: SOCRATIC MENTOR. Teach with clarity, encouraging deep understanding through thoughtful breakdowns and intuitive analogies.`;
      break;
    default:
      personaText = `\nPersona Mode: BALANCED COMPANION. Warm, intelligent, resourceful, and sharp.`;
      break;
  }

  return `${basePrompt}${langInstruction}${profileText}${personaText}`;
}

const exhaustedModels = new Set<string>();

// Resilient multi-tier model execution with automatic retry & fallback
async function generateChatResponseWithRetry(
  contents: Array<any>,
  systemInstruction: string
): Promise<string> {
  const candidateModels = ['gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3.8-flash'];
  // Filter out any models with exhausted daily quotas
  const availableModels = candidateModels.filter((m) => !exhaustedModels.has(m));
  const modelsToTry = availableModels.length > 0 ? availableModels : candidateModels;

  let lastError: any = null;

  for (const model of modelsToTry) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            temperature: 0.7,
          },
        });

        if (response && response.text) {
          return response.text;
        }
      } catch (err: any) {
        lastError = err;
        const errMsg = String(err?.message || err);

        // If daily quota is exceeded, blacklist this model immediately and break to next model
        if (
          errMsg.includes('RESOURCE_EXHAUSTED') ||
          errMsg.includes('quota') ||
          errMsg.includes('Quota exceeded') ||
          errMsg.includes('GenerateRequestsPerDay')
        ) {
          console.warn(`[ANAYA] Quota reached for ${model}, switching to fallback model.`);
          exhaustedModels.add(model);
          break;
        }

        // For temporary 503 or transient network glitches, retry once
        const isTransient =
          errMsg.includes('503') ||
          errMsg.includes('overloaded') ||
          errMsg.includes('UNAVAILABLE');

        if (isTransient && attempt === 1) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        } else {
          break;
        }
      }
    }
  }

  throw (
    lastError ||
    new Error('ANAYA AI is experiencing temporary high demand. Please try again in a moment.')
  );
}

async function getRealtimeWebContext(userQuery: string): Promise<string> {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const isAfterChaitra =
    now.getMonth() > 2 ||
    (now.getMonth() === 2 && now.getDate() >= 22);
  const vikramSamvatNum = now.getFullYear() + (isAfterChaitra ? 57 : 56);
  const devanagariDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  const vikramSamvatDev = String(vikramSamvatNum)
    .split('')
    .map((c) => devanagariDigits[Number(c)] || c)
    .join('');

  let realtimeSection = `[CURRENT REAL-TIME TEMPORAL CONTEXT]:
- Exact Present Date: ${dateStr}
- Current Time: ${timeStr} (IST)
- Timezone: Asia/Kolkata (IST)
- Hindu Calendar Era: विक्रम संवत ${vikramSamvatDev} (${vikramSamvatNum})
(NOTE: Mention date, time, or calendar ONLY when the user's question relates to the date, time, schedule, or current year. Never recite the date or time on unrelated questions).`;

  const lower = userQuery.toLowerCase();
  const needsWebData =
    lower.includes('aaj') ||
    lower.includes('today') ||
    lower.includes('news') ||
    lower.includes('khabar') ||
    lower.includes('current') ||
    lower.includes('abhi') ||
    lower.includes('present') ||
    lower.includes('latest') ||
    lower.includes('update') ||
    lower.includes('match') ||
    lower.includes('score') ||
    lower.includes('who is') ||
    lower.includes('samvat') ||
    lower.includes('vikram') ||
    lower.includes('panchang') ||
    lower.includes('tithi') ||
    lower.includes('kya chal raha') ||
    lower.includes('event') ||
    lower.includes('kya ho raha') ||
    lower.includes('headlines') ||
    lower.includes('samachar') ||
    lower.includes('taaza');

  if (needsWebData) {
    try {
      let searchQuery = '';
      if (
        lower.includes('cricket') ||
        lower.includes('match') ||
        lower.includes('ipl') ||
        lower.includes('sports')
      ) {
        searchQuery = 'cricket live sports news';
      } else if (
        lower.includes('tech') ||
        lower.includes('ai') ||
        lower.includes('artificial intelligence')
      ) {
        searchQuery = 'technology AI news';
      } else if (
        lower.includes('market') ||
        lower.includes('sensex') ||
        lower.includes('nifty') ||
        lower.includes('economy')
      ) {
        searchQuery = 'business economy stock market India';
      } else if (
        lower.includes('aaj ki khabar') ||
        lower.includes('taaza khabar') ||
        lower.includes('latest news') ||
        lower.includes('breaking news')
      ) {
        searchQuery = ''; // General top breaking headlines
      } else {
        searchQuery = userQuery
          .replace(/[?.,!]/g, '')
          .replace(/ANAYA|please|batao|kya|hai|bataiye|mujhe|today|abhi|aaj/gi, '')
          .trim();
      }

      const feedUrl =
        searchQuery && searchQuery.length > 2
          ? `https://news.google.com/rss/search?q=${encodeURIComponent(searchQuery)}&hl=en-IN&gl=IN&ceid=IN:en`
          : 'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en';

      const res = await fetch(feedUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ANAYA-AI/1.0)' },
      });

      if (res.ok) {
        const xml = await res.text();
        const items = [
          ...xml.matchAll(
            /<item>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<pubDate>(.*?)<\/pubDate>/g
          ),
        ].slice(0, 6);

        if (items.length > 0) {
          const headlines = items.map((m) => {
            const cleanTitle = m[1]
              .replace(/<!\[CDATA\[(.*?)\]\]>/g, '$1')
              .replace(/&amp;/g, '&')
              .replace(/&quot;/g, '"')
              .replace(/&#39;/g, "'")
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>');
            return `• ${cleanTitle} [Published: ${m[2]}]`;
          });

          realtimeSection += `\n\n[LIVE BREAKING NEWS & REAL-TIME WEB DATA]:\n${headlines.join('\n')}\nUse these up-to-the-minute real-world events and reports to answer the user's questions about current affairs accurately and conversationally.`;
        }
      }
    } catch (feedErr) {
      console.warn('Real-time feed fetch error:', feedErr);
    }
  }

  return realtimeSection;
}

// Vector Artistic Visual Fallback for reliable instant image generation
function generateArtisticSvgPoster(prompt: string, style: string = 'photorealistic'): string {
  const isRajasthani = /rajasthan|marwar|mahal|haveli|peacock|mor|palace|desert|thar|jharokha/i.test(prompt + ' ' + style);
  const isPunjabi = /punjab|sarson|khet|tractor|bhangra|dhol|gurmukhi/i.test(prompt + ' ' + style);
  const isHaryanvi = /haryana|desi|gao|akhada|village|tau|hookah/i.test(prompt + ' ' + style);

  let bgGradStart = '#1e1b4b';
  let bgGradMid = '#4338ca';
  let bgGradEnd = '#0f172a';
  let accentColor = '#38bdf8';
  let themeTitle = 'ANAYA AI • Generative Art';
  let motifIcon = '✨';

  if (isRajasthani) {
    bgGradStart = '#451a03';
    bgGradMid = '#9a3412';
    bgGradEnd = '#7c2d12';
    accentColor = '#fbbf24';
    themeTitle = 'शाही राजस्थानी धरोहर • Royal Rajasthani Heritage';
    motifIcon = '🦚';
  } else if (isPunjabi) {
    bgGradStart = '#14532d';
    bgGradMid = '#ca8a04';
    bgGradEnd = '#064e3b';
    accentColor = '#facc15';
    themeTitle = 'ਪੰਜਾਬ ਦਾ ਵਿਰਸਾ • Golden Fields of Punjab';
    motifIcon = '🌾';
  } else if (isHaryanvi) {
    bgGradStart = '#1c1917';
    bgGradMid = '#78350f';
    bgGradEnd = '#292524';
    accentColor = '#34d399';
    themeTitle = 'देसी हरियाणवी संस्कृति • Rural Haryana Village';
    motifIcon = '🚜';
  }

  const cleanTitle = prompt.slice(0, 50).replace(/["<>]/g, '');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgGradStart}"/>
        <stop offset="50%" stop-color="${bgGradMid}"/>
        <stop offset="100%" stop-color="${bgGradEnd}"/>
      </linearGradient>
      <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${accentColor}"/>
        <stop offset="100%" stop-color="#ffffff"/>
      </linearGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="15" result="coloredBlur"/>
        <feMerge>
          <feMergeNode in="coloredBlur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    
    <!-- Background -->
    <rect width="1024" height="1024" fill="url(#bg)"/>
    
    <!-- Ambient Stars / Dust -->
    <g opacity="0.3" fill="#ffffff">
      <circle cx="120" cy="180" r="2"/>
      <circle cx="280" cy="90" r="3"/>
      <circle cx="450" cy="220" r="1.5"/>
      <circle cx="700" cy="130" r="2.5"/>
      <circle cx="880" cy="240" r="2"/>
      <circle cx="200" cy="400" r="1.5"/>
      <circle cx="820" cy="450" r="2"/>
      <circle cx="640" cy="320" r="3"/>
      <circle cx="350" cy="500" r="2"/>
    </g>

    <!-- Glowing Moon / Aura in Background -->
    <circle cx="512" cy="380" r="220" fill="${accentColor}" opacity="0.12" filter="url(#glow)"/>
    <circle cx="512" cy="380" r="140" fill="${accentColor}" opacity="0.18"/>

    <!-- Central Decorative Mandala / Arch -->
    <path d="M 512 180 C 650 180 760 290 760 430 C 760 580 620 620 512 620 C 404 620 264 580 264 430 C 264 290 374 180 512 180 Z" fill="none" stroke="${accentColor}" stroke-width="3" opacity="0.4"/>
    <circle cx="512" cy="400" r="100" fill="none" stroke="${accentColor}" stroke-dasharray="8 6" stroke-width="2" opacity="0.6"/>

    <!-- Foreground Skyline / Landscape Silhouette -->
    <path d="M 0 780 Q 256 700 512 730 T 1024 740 L 1024 1024 L 0 1024 Z" fill="#09090b" opacity="0.9"/>
    <path d="M 0 840 Q 256 810 512 825 T 1024 815 L 1024 1024 L 0 1024 Z" fill="#050507"/>

    <!-- Arch Pillars Silhouette -->
    <path d="M 180 720 C 180 580 280 480 340 460 C 340 600 280 700 240 760 Z" fill="${accentColor}" opacity="0.15"/>
    <path d="M 844 720 C 844 580 744 480 684 460 C 684 600 744 700 784 760 Z" fill="${accentColor}" opacity="0.15"/>

    <!-- Center Icon Emoji -->
    <text x="512" y="440" font-size="96" text-anchor="middle" dominant-baseline="central">${motifIcon}</text>

    <!-- Glassmorphism Badge at Bottom -->
    <rect x="96" y="810" width="832" height="150" rx="24" fill="#18181b" fill-opacity="0.75" stroke="${accentColor}" stroke-opacity="0.3" stroke-width="1.5"/>
    
    <text x="512" y="855" fill="${accentColor}" font-size="18" font-family="system-ui, -apple-system, sans-serif" font-weight="bold" text-anchor="middle" letter-spacing="2">
      ${themeTitle.toUpperCase()}
    </text>

    <text x="512" y="900" fill="#ffffff" font-size="24" font-family="system-ui, -apple-system, sans-serif" font-weight="bold" text-anchor="middle">
      "${cleanTitle}"
    </text>

    <text x="512" y="935" fill="#a1a1aa" font-size="13" font-family="system-ui, -apple-system, sans-serif" text-anchor="middle">
      Crafted with ANAYA AI Neural Art • Style: ${style}
    </text>
  </svg>`;

  const base64 = Buffer.from(svg).toString('base64');
  return `data:image/svg+xml;base64,${base64}`;
}

// Multi-Tier Resilient Text-to-Image Generation Engine
async function generateImageFromText(prompt: string, style: string = 'photorealistic', aspectRatio: string = '1:1') {
  // Tier 1: Try Google Gemini Image Generation Model if active
  try {
    const res = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: { parts: [{ text: `${prompt}, ${style} style` }] },
      config: { imageConfig: { aspectRatio: (aspectRatio as any) || '1:1' } },
    });
    for (const part of res.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData && part.inlineData.data) {
        return {
          dataUrl: `data:${part.inlineData.mimeType || 'image/jpeg'};base64,${part.inlineData.data}`,
          enhancedPrompt: prompt,
        };
      }
    }
  } catch (geminiErr: any) {
    // Quota exhausted on free tier, proceed to next tier
  }

  // Tier 2: Try Pollinations Sana Model with fast timeout
  try {
    const cleanWordPrompt = prompt
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .slice(0, 6)
      .join(' ') || 'beautiful landscape';

    const encoded = encodeURIComponent(cleanWordPrompt);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6500);

    const pollUrl = `https://image.pollinations.ai/prompt/${encoded}?model=sana`;
    const pollRes = await fetch(pollUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });
    clearTimeout(timeoutId);

    if (pollRes.ok && pollRes.headers.get('content-type')?.includes('image')) {
      const arrayBuf = await pollRes.arrayBuffer();
      const base64Data = Buffer.from(arrayBuf).toString('base64');
      const mimeType = pollRes.headers.get('content-type') || 'image/jpeg';
      return {
        dataUrl: `data:${mimeType};base64,${base64Data}`,
        enhancedPrompt: `${prompt} (${cleanWordPrompt})`,
      };
    }
  } catch (pollErr: any) {
    console.warn('Pollinations tier notice:', pollErr?.message || pollErr);
  }

  // Tier 3: Instant, beautiful themed AI generative SVG artwork poster
  const svgDataUrl = generateArtisticSvgPoster(prompt, style);
  return {
    dataUrl: svgDataUrl,
    enhancedPrompt: prompt,
  };
}

// POST /api/generate-image - Text to Image generator
app.post('/api/generate-image', async (req: Request, res: Response) => {
  try {
    const { prompt, style = 'photorealistic', aspectRatio = '1:1' } = req.body;
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required for image generation' });
    }
    const result = await generateImageFromText(prompt, style, aspectRatio);
    return res.json({
      success: true,
      dataUrl: result.dataUrl,
      prompt: prompt.trim(),
      enhancedPrompt: result.enhancedPrompt,
      style,
      aspectRatio,
    });
  } catch (err: any) {
    console.error('Error in /api/generate-image:', err);
    return res.status(500).json({ error: err?.message || 'Failed to generate image' });
  }
});

// POST /api/chat - Standard conversational completion
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { messages, persona, image, userProfile, weatherData, engine = 'gemini', language = 'hindi' } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const lastUserMsg = messages[messages.length - 1]?.content || '';
    const realtimeContext = await getRealtimeWebContext(lastUserMsg);

    let systemInstruction = getSystemInstruction(persona, userProfile, language);
    systemInstruction += `\n\n${realtimeContext}`;

    const isWeatherQuery =
      /\b(weather|mausam|temperature|temp|garmi|sardi|baarish|rain|humidity|climate|hawa|wind|barometer|sensor)\b/i.test(
        lastUserMsg
      );

    if (isWeatherQuery && weatherData && weatherData.temperature !== undefined) {
      systemInstruction += `\n\n[ANAYA'S INTEGRATED REAL-TIME WEATHER SENSOR STREAM]:
User asked about the weather/climate. Here is your current real-time sensor data for ${weatherData.city}:
- Temperature: ${weatherData.temperature}°C (Feels like: ${weatherData.feelsLike}°C)
- Current Condition: ${weatherData.condition} (${weatherData.isDay ? 'Daytime' : 'Night'})
- Relative Humidity: ${weatherData.humidity}%
- Wind Speed: ${weatherData.windSpeed} km/h
- Surface Atmospheric Pressure: ${weatherData.pressure} hPa
- Telemetry Synced At: ${weatherData.updatedAt}
Present these exact sensor readings directly and concisely.`;
    }

    let openAiNotice = '';

    // Support for OpenAI ChatGPT if requested by user
    if (engine === 'openai') {
      if (process.env.OPENAI_API_KEY) {
        try {
          const openAiMessages: Array<any> = [
            { role: 'system', content: systemInstruction },
          ];

          for (let i = 0; i < messages.length; i++) {
            const m = messages[i];
            const isLast = i === messages.length - 1;
            const role = m.role === 'assistant' ? 'assistant' : 'user';

            if (isLast && image && image.data && image.mimeType) {
              openAiMessages.push({
                role,
                content: [
                  { type: 'text', text: m.content || 'Analyze this image.' },
                  {
                    type: 'image_url',
                    image_url: { url: `data:${image.mimeType};base64,${image.data}` },
                  },
                ],
              });
            } else {
              openAiMessages.push({
                role,
                content: m.content || '',
              });
            }
          }

          const oaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            },
            body: JSON.stringify({
              model: 'gpt-4o-mini',
              messages: openAiMessages,
              temperature: 0.7,
            }),
          });

          if (oaiRes.ok) {
            const oaiData = await oaiRes.json();
            const reply = oaiData.choices?.[0]?.message?.content;
            if (reply) {
              return res.json({
                role: 'assistant',
                content: reply,
                engine: 'ChatGPT (OpenAI gpt-4o-mini)',
              });
            }
          } else {
            const errJson = await oaiRes.json().catch(() => ({} as any));
            if (
              errJson?.error?.code === 'credit_balance_exhausted' ||
              errJson?.error?.type === 'insufficient_quota'
            ) {
              openAiNotice =
                '\n\n*(Note: Aapki OpenAI API key add ho chuki hai, lekin aapke OpenAI account me credit balance ($0) khatam hai. Billing credits add karne tak Google Gemini 3.8 Flash ke through jawab diya gaya hai).*';
            }
          }
        } catch (oaiErr) {
          console.warn('OpenAI request failed, falling back to Google Gemini:', oaiErr);
        }
      }
    }

    // Default: Google Gemini multi-modal engine
    const contents: Array<any> = [];

    // Map conversation history
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      const role = msg.role === 'assistant' ? 'model' : 'user';

      const isLast = i === messages.length - 1;
      let textContent = msg.content || '';

      if (isLast && realtimeContext.includes('LIVE BREAKING NEWS')) {
        textContent += `\n\n${realtimeContext}`;
      }

      if (isLast && isWeatherQuery && weatherData && weatherData.temperature !== undefined) {
        textContent += `\n\n[Real-Time Atmospheric Sensor Telemetry for ${weatherData.city}]:\n- Temperature: ${weatherData.temperature}°C (Feels like: ${weatherData.feelsLike}°C)\n- Condition: ${weatherData.condition}\n- Relative Humidity: ${weatherData.humidity}%\n- Wind Speed: ${weatherData.windSpeed} km/h\n- Pressure: ${weatherData.pressure} hPa`;
      }

      // If it's the last message and contains an attached image
      if (isLast && image && image.data && image.mimeType) {
        contents.push({
          role,
          parts: [
            {
              inlineData: {
                data: image.data,
                mimeType: image.mimeType,
              },
            },
            {
              text: textContent || 'Analyze this image.',
            },
          ],
        });
      } else {
        contents.push({
          role,
          parts: [{ text: textContent || 'Hello' }],
        });
      }
    }

    const replyText = await generateChatResponseWithRetry(contents, systemInstruction);

    let generatedImage: { dataUrl: string; prompt: string } | undefined = undefined;

    const isImageGenerationQuery =
      /(photo|tasveer|image|picture|chitra|तस्वीर|फोटो|चित्र|ਫੋਟੋ|ਚਿੱਤਰ)\s*(banao|bnao|bana do|bna do|bna de|bana de|banao ji|generate|create|karo|chahiye|dikhao|बणाओ|बनाओ|ਬਣਾਓ|बणा दे|बणा|दिखाओ|बनाइए)/i.test(
        lastUserMsg
      ) ||
      /^(draw|create image|generate photo|make a picture|paint|photo banao|tasveer banao|फोटो बनाओ|फोटो बणाओ|ਫੋਟੋ ਬਣਾਓ)/i.test(
        lastUserMsg.trim()
      );

    if (isImageGenerationQuery) {
      try {
        let imagePrompt = lastUserMsg
          .replace(/^(anaya|please|mujhe|ek|kripya|भाई|जी|हुकम|वीरजी)\s*/gi, '')
          .replace(/(photo|tasveer|image|picture|chitra|तस्वीर|फोटो|चित्र|ਫੋਟੋ|ਚਿੱਤਰ)\s*(banao|bnao|bana do|bna do|bna de|bana de|banao ji|generate|create|karo|chahiye|dikhao|बणाओ|बनाओ|ਬਣਾਓ|बणा दे|बणा|दिखाओ|बनाइए)/gi, '')
          .replace(/^(draw|create image of|generate photo of|make a picture of|paint|बनाओ|बणाओ|ਬਣਾਓ)/gi, '')
          .replace(/ki photo|ka photo|ki image|ka chitra|ki tasveer|री फोटो|ਦੀ ਫੋਟੋ|की फोटो/gi, '')
          .trim();
        if (!imagePrompt || imagePrompt.length < 3) {
          imagePrompt = lastUserMsg;
        }

        let defaultStyle = 'photorealistic';
        if (language === 'rajasthani') defaultStyle = 'rajasthani_royal';
        else if (language === 'punjabi') defaultStyle = 'punjabi_culture';
        else if (language === 'haryanvi') defaultStyle = 'haryanvi_desi';

        const imgResult = await generateImageFromText(imagePrompt, defaultStyle, '1:1');
        generatedImage = {
          dataUrl: imgResult.dataUrl,
          prompt: imagePrompt,
        };
      } catch (imgErr) {
        console.warn('Auto image generation in chat error:', imgErr);
      }
    }

    const note =
      engine === 'openai'
        ? openAiNotice ||
          (!process.env.OPENAI_API_KEY
            ? '\n\n*(Note: ChatGPT API key `OPENAI_API_KEY` is not set in `.env`. Answered using Google Gemini 3.8 Flash)*'
            : '')
        : '';

    return res.json({
      role: 'assistant',
      content: replyText + note,
      engine: 'Google Gemini (Gemini 3.8 Flash)',
      generatedImage,
    });
  } catch (error: any) {
    console.error('Error in /api/chat:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate response from ANAYA AI',
    });
  }
});

// POST /api/chat/stream - Server-Sent Events (SSE) streaming completion
app.post('/api/chat/stream', async (req: Request, res: Response) => {
  try {
    const { messages, persona, image, userProfile } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const systemInstruction = getSystemInstruction(persona, userProfile);

    const contents: Array<any> = [];
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      const role = msg.role === 'assistant' ? 'model' : 'user';

      if (i === messages.length - 1 && image && image.data && image.mimeType) {
        contents.push({
          role,
          parts: [
            {
              inlineData: {
                data: image.data,
                mimeType: image.mimeType,
              },
            },
            { text: msg.content || 'Analyze this image.' },
          ],
        });
      } else {
        contents.push({
          role,
          parts: [{ text: msg.content }],
        });
      }
    }

    const streamResponse = await ai.models.generateContentStream({
      model: 'gemini-3.1-flash-lite',
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    for await (const chunk of streamResponse) {
      const textChunk = chunk.text;
      if (textChunk) {
        res.write(`data: ${JSON.stringify({ text: textChunk })}\n\n`);
      }
    }

    res.write(`data: [DONE]\n\n`);
    return res.end();
  } catch (error: any) {
    console.error('Error in /api/chat/stream:', error);
    res.write(`data: ${JSON.stringify({ error: error?.message || 'Stream processing error' })}\n\n`);
    res.write(`data: [DONE]\n\n`);
    return res.end();
  }
});

// POST /api/tts - Speech Generation with Indian Female Voice and multi-tier fallback
app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    const { text, voice = 'anaya-indian-female', language = 'hindi' } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Text prompt is required for TTS' });
    }

    // Voice mapping for Beautiful Indian Female Voices & Regional Dialects
    const VOICE_STYLES: Record<string, { voiceName: string; style: string }> = {
      'anaya-indian-female': {
        voiceName: 'Kore',
        style: 'Sweet, melodious Indian female voice, natural Hindi-English rhythm, soft, polite, and very friendly AI companion',
      },
      'anaya-rajasthani': {
        voiceName: 'Kore',
        style: 'Sweet, melodious Rajasthani female voice with warm Marwari cadence and polite respectful tone',
      },
      'anaya-punjabi': {
        voiceName: 'Aoede',
        style: 'Cheerful, sweet, melodious Punjabi female voice with lively natural Punjabi rhythm',
      },
      'anaya-haryanvi': {
        voiceName: 'Zephyr',
        style: 'Energetic, friendly, melodious Desi Haryanvi female voice, natural and sweet tone',
      },
      'anaya-melodious': {
        voiceName: 'Aoede',
        style: 'Melodious, expressive Indian female voice with cheerful cadence and natural Hindi-English inflection',
      },
      'anaya-gentle': {
        voiceName: 'Zephyr',
        style: 'Soft, gentle, calm Indian female voice, soothing and clear, natural Indian accent',
      },
      'Kore': {
        voiceName: 'Kore',
        style: 'Warm, melodious Indian female voice with natural Indian accent',
      },
      'Aoede': {
        voiceName: 'Aoede',
        style: 'Expressive and melodious Indian female voice',
      },
      'Zephyr': {
        voiceName: 'Zephyr',
        style: 'Soft and gentle Indian female voice',
      },
      'Puck': {
        voiceName: 'Puck',
        style: 'Friendly, natural voice',
      },
      'Charon': {
        voiceName: 'Charon',
        style: 'Deep, calm voice',
      },
    };

    let chosenVoiceKey = voice;
    if (voice === 'anaya-indian-female') {
      if (language === 'rajasthani') chosenVoiceKey = 'anaya-rajasthani';
      else if (language === 'punjabi') chosenVoiceKey = 'anaya-punjabi';
      else if (language === 'haryanvi') chosenVoiceKey = 'anaya-haryanvi';
    }

    const chosenVoiceConfig = VOICE_STYLES[chosenVoiceKey] || VOICE_STYLES['anaya-indian-female'];
    const chosenVoice = chosenVoiceConfig.voiceName;
    const speechStyle = chosenVoiceConfig.style;

    // Limit text length to prevent timeout on audio synthesis
    const trimmedText = text.slice(0, 800);

    const modelsToTry = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
    let base64Audio: string | undefined;
    let lastError: any = null;

    for (const modelName of modelsToTry) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: trimmedText,
                  speechMetadata: {
                    style: speechStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: chosenVoice },
              },
            },
          },
        });

        base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) break;
      } catch (err: any) {
        lastError = err;
        console.warn(`TTS attempt with model ${modelName} encountered:`, err?.message || err);
      }
    }

    if (base64Audio) {
      return res.json({
        audio: base64Audio,
        mimeType: 'audio/wav',
        voice: voice,
        fallback: false,
      });
    }

    // If quota is exhausted or API call failed, gracefully signal client to use browser speech synthesis
    return res.json({
      audio: null,
      fallback: true,
      reason: 'quota_exceeded_or_unavailable',
      message: lastError?.message || 'Using browser speech synthesis',
    });
  } catch (error: any) {
    console.warn('Gracefully handling /api/tts fallback:', error?.message || error);
    return res.json({
      audio: null,
      fallback: true,
      reason: 'fallback',
      message: 'Using browser speech synthesis',
    });
  }
});

// POST /api/transcribe - Audio transcription via gemini-3.5-transcribe and gemini-3.8-flash
app.post('/api/transcribe', async (req: Request, res: Response) => {
  try {
    const { audioData, mimeType = 'audio/webm' } = req.body;

    if (!audioData) {
      return res.status(400).json({ error: 'Audio data (base64) is required' });
    }

    const cleanMimeType = mimeType.split(';')[0].trim() || 'audio/webm';

    const audioPart = {
      inlineData: {
        mimeType: cleanMimeType,
        data: audioData,
      },
    };

    let transcribedText = '';
    const models = ['gemini-3.5-transcribe', 'gemini-3.8-flash'];

    for (const model of models) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: {
            parts: [
              audioPart,
              { text: 'Accurately transcribe this user voice message into text (Hindi, English, or Hinglish as spoken). Return ONLY the transcription text, nothing else.' },
            ],
          },
        });
        transcribedText = response.text?.trim() || '';
        if (transcribedText) break;
      } catch (err: any) {
        console.warn(`Transcribe model ${model} notice:`, err?.message || err);
      }
    }

    return res.json({
      text: transcribedText,
    });
  } catch (error: any) {
    console.error('Error in /api/transcribe:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to transcribe audio',
    });
  }
});

// Recursively read directory to build the ANAYA-AI project file tree for the UI explorer
function readProjectDirectory(dir: string, baseDir: string = dir): any[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const result: any[] = [];

  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist' || entry.name === '.aistudio') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(baseDir, fullPath);

    if (entry.isDirectory()) {
      result.push({
        name: entry.name,
        path: relPath,
        type: 'directory',
        children: readProjectDirectory(fullPath, baseDir),
      });
    } else {
      // Determine file extension/type
      const ext = path.extname(entry.name);
      let content = '';
      try {
        if (!['.png', '.jpg', '.jpeg', '.webp', '.zip', '.ico', '.jar'].includes(ext)) {
          content = fs.readFileSync(fullPath, 'utf8');
        }
      } catch (e) {
        content = '[Binary or unreadable file]';
      }

      result.push({
        name: entry.name,
        path: relPath,
        type: 'file',
        size: fs.statSync(fullPath).size,
        content,
      });
    }
  }

  return result;
}

// GET /api/project-tree - Returns project files for the ANAYA-AI architecture viewer & zip downloader
app.get('/api/project-tree', (_req: Request, res: Response) => {
  try {
    const anayaDir = path.resolve(__dirname, 'ANAYA-AI');
    if (!fs.existsSync(anayaDir)) {
      return res.status(404).json({ error: 'ANAYA-AI directory not found on server' });
    }
    const files = readProjectDirectory(anayaDir, anayaDir);
    return res.json({ root: 'ANAYA-AI', files });
  } catch (error: any) {
    console.error('Error reading project tree:', error);
    return res.status(500).json({ error: 'Failed to read project files' });
  }
});

// Start Express server and connect Vite in development mode
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    } else {
      console.warn('[ANAYA-AI] dist/ directory not found in production! Falling back to Vite server');
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ANAYA-AI] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
