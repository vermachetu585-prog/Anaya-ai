# ANAYA-AI Ecosystem 🌌
> **Adaptive Neural Assistant & Yielding Avatar**  
> Next-Generation Multi-Modal Artificial Intelligence Assistant across Web, Backend API, and Android Studio Native Client.

---

## 📁 Repository Structure

```text
ANAYA-AI/
├── frontend/                     # Standalone Web Client
│   ├── index.html                # Responsive Glassmorphic UI layout
│   ├── style.css                 # Cyber-luxe CSS design & audio wave animations
│   └── app.js                    # Multi-turn chat, speech recorder & TTS engine
│
├── backend/                      # Node.js + Express API Server
│   ├── server.js                 # Gemini 3.8 Flash & Speech Proxy Endpoints
│   ├── package.json              # Backend dependencies (@google/genai, cors, express)
│   └── .env                      # API keys and environment configurations
│
├── android/                      # Native Android Studio Project
│   ├── app/                      # Main Jetpack Compose Application module
│   │   ├── build.gradle.kts      # Android dependencies (Compose, Retrofit, Coil)
│   │   └── src/main/
│   │       ├── AndroidManifest.xml
│   │       └── java/com/anaya/ai/
│   │           ├── MainActivity.kt
│   │           ├── network/AnayaApiService.kt
│   │           ├── viewmodel/AnayaViewModel.kt
│   │           ├── ui/screens/ChatScreen.kt
│   │           └── ui/theme/
│   ├── build.gradle.kts          # Top-level Gradle configuration
│   ├── settings.gradle.kts       # Gradle module settings
│   └── gradle/wrapper/           # Gradle Wrapper 8.7
│
└── README.md                     # Comprehensive Architecture & Getting Started Guide
```

---

## ⚡ Core Capabilities

1. **Multi-Modal Reasoning**: Powered by Google's `gemini-3.8-flash` for high-speed textual answers, system architecture, code generation, and computer vision image analysis.
2. **Lifelike Neural Speech (TTS)**: Powered by `gemini-3.8-flash-lite-tts` returning high-fidelity 24kHz mono audio with selectable voice personalities (`Kore`, `Zephyr`, `Puck`, `Fenrir`, `Charon`).
3. **Voice Audio Transcription**: Transcribes user speech via `gemini-3.5-transcribe` or native Web Speech / Android RecognizerIntent.
4. **Adaptive Persona Modes**:
   - **Balanced Companion**: Empathetic, witty, and resourceful daily partner.
   - **Tech Architect**: Senior engineer specializing in Jetpack Compose, Node.js, and system design.
   - **Creative Muse**: Visionary ideation, poetic copywriting, and UX design.
   - **Executive Brief**: Concise, high-density bulleted insights without fluff.
5. **Cross-Platform Native Experience**:
   - Web application with real-time audio visualizer waves and streaming Markdown rendering.
   - Native Android Studio application with edge-to-edge Material 3 Jetpack Compose, Retrofit 2 networking, and camera/mic integrations.

---

## 🚀 Quick Start Guide

### 1. Backend Server Setup

Navigate into the `backend/` directory:

```bash
cd ANAYA-AI/backend
npm install
```

Configure your environment:
1. Open `.env` and add your Gemini API key:
   ```env
   GEMINI_API_KEY=YOUR_GEMINI_API_KEY
   PORT=5000
   NODE_ENV=development
   ```

Start the backend:
```bash
npm start
```
The server will boot on `http://localhost:5000`. You can verify by opening `http://localhost:5000/api/health`.

---

### 2. Standalone Frontend Setup

The frontend is zero-dependency vanilla HTML5, CSS3, and JavaScript!

1. Open `ANAYA-AI/frontend/index.html` directly in any modern browser, OR serve it with any static server:
   ```bash
   cd ANAYA-AI/frontend
   npx serve .
   ```
2. By default, the frontend sends requests to `/api/chat` and `/api/tts`. When running alongside `backend/server.js`, you can proxy requests or configure the API URL directly in `app.js`.

---

### 3. Android Studio Setup

1. Open **Android Studio** (Hedgehog, Iguana, or Koala).
2. Click **Open** and select the folder:
   ```text
   ANAYA-AI/android
   ```
3. Allow Gradle to sync. The project uses Gradle 8.7 and Kotlin 1.9.24.
4. Set the Backend URL in `AnayaApiService.kt`:
   - If testing in the **Android Emulator**, the default `http://10.0.2.2:5000/` automatically routes to your computer's `localhost:5000`.
   - If testing on a **physical device**, update `BASE_URL` to your computer's Wi-Fi LAN IP (e.g. `http://192.168.1.100:5000/`) or your deployed Cloud Run URL.
5. Hit **Run (Shift + F10)** on your target Android device or emulator!

---

## 📡 REST API Reference

### 1. Health Status
`GET /api/health`
- **Response**:
  ```json
  {
    "status": "online",
    "service": "ANAYA-AI Backend Core",
    "geminiConfigured": true,
    "timestamp": "2026-10-04T23:58:00.000Z"
  }
  ```

### 2. Conversational Chat & Multimodal Vision
`POST /api/chat`
- **Headers**: `Content-Type: application/json`
- **Body**:
  ```json
  {
    "messages": [
      { "role": "user", "content": "How do I build a clean Android Compose UI?" }
    ],
    "persona": "architect",
    "image": null
  }
  ```
- **Response**:
  ```json
  {
    "role": "assistant",
    "content": "To build a clean Android Compose UI, decouple your ViewModels..."
  }
  ```

### 3. Speech Synthesis (TTS)
`POST /api/tts`
- **Body**:
  ```json
  {
    "text": "Hello, I am ANAYA.",
    "voice": "Kore"
  }
  ```
- **Response**:
  ```json
  {
    "audio": "<base64_wav_bytes>",
    "mimeType": "audio/wav",
    "voice": "Kore"
  }
  ```

### 4. Audio Transcription
`POST /api/transcribe`
- **Body**:
  ```json
  {
    "audioData": "<base64_encoded_audio>",
    "mimeType": "audio/webm"
  }
  ```
- **Response**:
  ```json
  {
    "text": "The transcribed user speech output."
  }
  ```

---

## 🔒 Security & Best Practices
- Never commit private API keys to git repositories.
- Use `Android Keystore` or server-side OAuth for production authentication.
- All AI model requests are mediated exclusively through the secure Node.js backend.

---

## 📄 License
Licensed under Apache 2.0. Built for developers crafting multi-modal AI ecosystems.
