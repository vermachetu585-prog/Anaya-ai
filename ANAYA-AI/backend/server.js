import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for web clients and Android apps
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '35mb' }));
app.use(express.urlencoded({ extended: true, limit: '35mb' }));

// Initialize official @google/genai SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Helper for dynamic Persona instructions
function buildSystemInstruction(persona = 'balanced', userProfile) {
  const basePrompt = `You are ANAYA (Adaptive Neural Assistant & Yielding Avatar), an advanced multi-modal artificial intelligence companion.
You are articulate, proactive, intellectually curious, empathetic, and exceptionally capable across programming, system design, creative thinking, logical problem solving, science, and daily planning.
Format responses cleanly with Markdown (code blocks, bullet points, headers) when suitable.
You communicate directly, avoiding robotic disclaimers. If given code, provide production-ready solutions.`;

  const profileText = userProfile?.name
    ? `\nUser's preferred name: ${userProfile.name}. User background/context: ${userProfile.context || 'General software engineer/creator'}.`
    : '';

  switch (persona) {
    case 'architect':
      return `${basePrompt}${profileText}\nPersona Mode: SOFTWARE ARCHITECT & TECH LEAD. Specialize in Android (Jetpack Compose, Kotlin, Coroutines), Node.js, system design, and high-performance algorithms.`;
    case 'creative':
      return `${basePrompt}${profileText}\nPersona Mode: CREATIVE STRATEGIST & IDEATION COMPANION. Focus on visionary product ideas, vivid storytelling, UX design, and poetic insight.`;
    case 'concise':
      return `${basePrompt}${profileText}\nPersona Mode: EXECUTIVE CONCISE. Keep answers terse, high-signal, bulleted, and immediately actionable. Eliminate fluff.`;
    case 'mentor':
      return `${basePrompt}${profileText}\nPersona Mode: SOCRATIC MENTOR. Teach with clarity, encouraging deep understanding through thoughtful breakdowns and intuitive analogies.`;
    default:
      return `${basePrompt}${profileText}\nPersona Mode: BALANCED COMPANION. Warm, intelligent, resourceful, and sharp.`;
  }
}

// 1. Health Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'ANAYA-AI Backend Core',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// 2. Chat Endpoint (Multi-turn + Multimodal Vision)
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, persona, image, userProfile } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const systemInstruction = buildSystemInstruction(persona, userProfile);
    const contents = [];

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

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const reply = response.text || 'I processed your query, but no text output was generated.';
    return res.json({
      role: 'assistant',
      content: reply,
    });
  } catch (error) {
    console.error('Error in /api/chat:', error);
    return res.status(500).json({
      error: error?.message || 'Internal server error processing ANAYA chat.',
    });
  }
});

// 3. Streaming Chat Endpoint (Server-Sent Events)
app.post('/api/chat/stream', async (req, res) => {
  try {
    const { messages, persona, image, userProfile } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const systemInstruction = buildSystemInstruction(persona, userProfile);
    const contents = [];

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
      model: 'gemini-3.8-flash',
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
  } catch (error) {
    console.error('Error in /api/chat/stream:', error);
    res.write(`data: ${JSON.stringify({ error: error?.message || 'Streaming failed' })}\n\n`);
    res.write(`data: [DONE]\n\n`);
    return res.end();
  }
});

// 4. Text-To-Speech (Gemini 3.8 Flash Lite TTS)
app.post('/api/tts', async (req, res) => {
  try {
    const { text, voice = 'Kore' } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Valid text is required for TTS synthesis' });
    }

    const allowedVoices = ['Kore', 'Zephyr', 'Puck', 'Fenrir', 'Charon'];
    const chosenVoice = allowedVoices.includes(voice) ? voice : 'Kore';
    const trimmed = text.slice(0, 1000);

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: trimmed,
              speechMetadata: {
                style: 'Clear, modern, natural assistant',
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

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return res.status(500).json({ error: 'No audio generated by TTS model' });
    }

    return res.json({
      audio: base64Audio,
      mimeType: 'audio/wav',
      voice: chosenVoice,
    });
  } catch (error) {
    console.error('Error in /api/tts:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to synthesize speech.',
    });
  }
});

// 5. Audio Transcription (Gemini 3.5 Transcribe)
app.post('/api/transcribe', async (req, res) => {
  try {
    const { audioData, mimeType = 'audio/webm' } = req.body;

    if (!audioData) {
      return res.status(400).json({ error: 'Base64 audioData is required' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioData,
            },
          },
          { text: 'Transcribe this user speech accurately.' },
        ],
      },
    });

    return res.json({
      text: response.text || '',
    });
  } catch (error) {
    console.error('Error in /api/transcribe:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to transcribe audio.',
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[ANAYA-AI Backend] Listening on port ${PORT}`);
});
