// ANAYA-AI Standalone Client Application

const state = {
  messages: [],
  activePersona: 'balanced',
  activeVoice: 'Kore',
  autoSpeak: true,
  currentAttachedImage: null, // { data: base64, mimeType }
  isRecording: false,
  isPlayingAudio: false,
};

let mediaRecorder = null;
let audioChunks = [];
let activeAudioElement = null;

// DOM Elements
const messagesContainer = document.getElementById('messagesContainer');
const promptInput = document.getElementById('promptInput');
const sendBtn = document.getElementById('sendBtn');
const micBtn = document.getElementById('micBtn');
const imageUploadInput = document.getElementById('imageUploadInput');
const imagePreviewTray = document.getElementById('imagePreviewTray');
const imagePreviewImg = document.getElementById('imagePreviewImg');
const removeImageBtn = document.getElementById('removeImageBtn');
const voiceSelect = document.getElementById('voiceSelect');
const testVoiceBtn = document.getElementById('testVoiceBtn');
const autoVoiceToggle = document.getElementById('autoVoiceToggle');
const autoVoiceStatus = document.getElementById('autoVoiceStatus');
const currentPersonaLabel = document.getElementById('currentPersonaLabel');
const audioVisualizerBar = document.getElementById('audioVisualizerBar');
const stopAudioBtn = document.getElementById('stopAudioBtn');
const clearChatBtn = document.getElementById('clearChatBtn');
const personaBtns = document.querySelectorAll('.persona-btn');
const quickChips = document.querySelectorAll('.quick-chip');

// Initialize
function init() {
  setupEventListeners();
  loadSavedPreferences();
}

function setupEventListeners() {
  sendBtn.addEventListener('click', handleSendMessage);
  
  promptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  // Auto-resize textarea
  promptInput.addEventListener('input', () => {
    promptInput.style.height = 'auto';
    promptInput.style.height = Math.min(promptInput.scrollHeight, 120) + 'px';
  });

  // Persona switching
  personaBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      personaBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.activePersona = btn.dataset.persona;
      const title = btn.querySelector('strong').innerText;
      currentPersonaLabel.innerText = `Active: ${title}`;
    });
  });

  // Voice selection
  voiceSelect.addEventListener('change', (e) => {
    state.activeVoice = e.target.value;
  });

  testVoiceBtn.addEventListener('click', () => {
    speakText(`Greetings! I am ANAYA, synthesized with the ${state.activeVoice} voice core.`);
  });

  // Auto speak toggle
  autoVoiceToggle.addEventListener('click', () => {
    state.autoSpeak = !state.autoSpeak;
    autoVoiceToggle.classList.toggle('active', state.autoSpeak);
    autoVoiceStatus.innerText = state.autoSpeak ? 'ON' : 'OFF';
  });

  // Clear chat
  clearChatBtn.addEventListener('click', () => {
    if (confirm('Clear the entire conversation history?')) {
      state.messages = [];
      messagesContainer.innerHTML = '';
      showWelcomeCard();
    }
  });

  // Quick prompt chips
  quickChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      promptInput.value = chip.dataset.prompt;
      handleSendMessage();
    });
  });

  // Image Upload
  imageUploadInput.addEventListener('change', handleImageUpload);
  removeImageBtn.addEventListener('click', clearAttachedImage);

  // Mic Button (Speech-to-text)
  micBtn.addEventListener('click', toggleVoiceRecording);

  // Stop Audio
  stopAudioBtn.addEventListener('click', stopAudioPlayback);
}

function loadSavedPreferences() {
  const savedVoice = localStorage.getItem('anaya_voice');
  if (savedVoice) {
    state.activeVoice = savedVoice;
    voiceSelect.value = savedVoice;
  }
}

// Image handling
function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    const base64Data = event.target.result.split(',')[1];
    state.currentAttachedImage = {
      data: base64Data,
      mimeType: file.type || 'image/jpeg',
      dataUrl: event.target.result,
    };
    imagePreviewImg.src = event.target.result;
    imagePreviewTray.style.display = 'flex';
  };
  reader.readAsDataURL(file);
}

function clearAttachedImage() {
  state.currentAttachedImage = null;
  imageUploadInput.value = '';
  imagePreviewTray.style.display = 'none';
  imagePreviewImg.src = '';
}

// Voice recording using Web Speech or MediaRecorder
async function toggleVoiceRecording() {
  if (state.isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
}

async function startRecording() {
  // Check for Web Speech API first
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    state.isRecording = true;
    micBtn.classList.add('recording');

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      promptInput.value = (promptInput.value + ' ' + transcript).trim();
      promptInput.focus();
    };

    recognition.onerror = (e) => {
      console.warn('Speech recognition error:', e);
      fallbackMediaRecorder();
    };

    recognition.onend = () => {
      state.isRecording = false;
      micBtn.classList.remove('recording');
    };

    try {
      recognition.start();
      return;
    } catch (e) {
      console.warn('SpeechRecognition start failed, trying MediaRecorder fallback', e);
    }
  }

  fallbackMediaRecorder();
}

async function fallbackMediaRecorder() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result.split(',')[1];
        try {
          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioData: base64, mimeType: 'audio/webm' }),
          });
          const data = await res.json();
          if (data.text) {
            promptInput.value = (promptInput.value + ' ' + data.text).trim();
            promptInput.focus();
          }
        } catch (err) {
          console.error('Transcription error:', err);
        }
      };
      reader.readAsDataURL(audioBlob);
    };

    mediaRecorder.start();
    state.isRecording = true;
    micBtn.classList.add('recording');
  } catch (err) {
    alert('Microphone access is not available or was blocked.');
    state.isRecording = false;
    micBtn.classList.remove('recording');
  }
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
  }
  state.isRecording = false;
  micBtn.classList.remove('recording');
}

// Send Message Flow
async function handleSendMessage() {
  const content = promptInput.value.trim();
  const attachedImg = state.currentAttachedImage;

  if (!content && !attachedImg) return;

  // Clear input field
  promptInput.value = '';
  promptInput.style.height = 'auto';

  // Remove welcome card if visible
  const welcomeCard = document.querySelector('.welcome-card');
  if (welcomeCard) welcomeCard.remove();

  // Add user message to UI & state
  const userMsg = {
    role: 'user',
    content: content || '[Attached Image]',
    image: attachedImg ? attachedImg.dataUrl : null,
  };
  state.messages.push(userMsg);
  appendMessageToUI(userMsg);

  // Clear attached image tray
  clearAttachedImage();

  // Create placeholder for assistant response
  const assistantMsgObj = {
    role: 'assistant',
    content: '',
  };
  const assistantBubble = appendMessageToUI(assistantMsgObj, true);

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: state.messages,
        persona: state.activePersona,
        image: attachedImg ? { data: attachedImg.data, mimeType: attachedImg.mimeType } : null,
      }),
    });

    const data = await res.json();
    if (data.error) throw new Error(data.error);

    assistantMsgObj.content = data.content;
    state.messages.push(assistantMsgObj);
    updateMessageContent(assistantBubble, data.content);

    // Auto speak response if enabled
    if (state.autoSpeak && data.content) {
      speakText(data.content);
    }
  } catch (err) {
    console.error('Chat error:', err);
    updateMessageContent(assistantBubble, `⚠️ **Error generating response:** ${err.message}`);
  }
}

// Render message in container
function appendMessageToUI(msg, isLoading = false) {
  const row = document.createElement('div');
  row.className = `message-bubble-row ${msg.role}`;

  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.innerText = msg.role === 'assistant' ? 'A' : 'U';

  const body = document.createElement('div');
  body.className = 'message-body';

  // If user attached an image, render preview
  if (msg.image) {
    const imgEl = document.createElement('img');
    imgEl.className = 'message-image-attachment';
    imgEl.src = msg.image;
    body.appendChild(imgEl);
  }

  const contentBox = document.createElement('div');
  contentBox.className = 'message-content';

  if (isLoading) {
    contentBox.innerHTML = '<span class="loading-dots">ANAYA is thinking...</span>';
  } else {
    contentBox.innerHTML = formatMarkdown(msg.content);
  }

  body.appendChild(contentBox);

  // Action buttons for assistant
  if (msg.role === 'assistant' && !isLoading) {
    addMessageActions(body, msg.content);
  }

  row.appendChild(avatar);
  row.appendChild(body);
  messagesContainer.appendChild(row);
  scrollToBottom();

  return row;
}

function updateMessageContent(row, markdownText) {
  const contentBox = row.querySelector('.message-content');
  const body = row.querySelector('.message-body');
  contentBox.innerHTML = formatMarkdown(markdownText);
  addMessageActions(body, markdownText);
  scrollToBottom();
}

function addMessageActions(body, text) {
  const existingActions = body.querySelector('.message-actions');
  if (existingActions) existingActions.remove();

  const actions = document.createElement('div');
  actions.className = 'message-actions';

  // Speak button
  const speakBtn = document.createElement('button');
  speakBtn.className = 'msg-action-btn';
  speakBtn.innerHTML = '🔊 Speak';
  speakBtn.addEventListener('click', () => speakText(text));

  // Copy button
  const copyBtn = document.createElement('button');
  copyBtn.className = 'msg-action-btn';
  copyBtn.innerHTML = '📋 Copy';
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(text);
    copyBtn.innerHTML = '✅ Copied!';
    setTimeout(() => { copyBtn.innerHTML = '📋 Copy'; }, 2000);
  });

  actions.appendChild(speakBtn);
  actions.appendChild(copyBtn);
  body.appendChild(actions);
}

// Markdown parser helper
function formatMarkdown(text) {
  if (!text) return '';

  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks ```code```
  html = html.replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gi, (_match, lang, code) => {
    return `<pre><code class="language-${lang}">${code.trim()}</code></pre>`;
  });

  // Inline code `code`
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Bold **text**
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Italics *text*
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Bullet points
  html = html.replace(/^\s*-\s+(.*)$/gim, '• $1<br>');

  // Newlines to <br>
  html = html.replace(/\n/g, '<br>');

  return html;
}

// Text to Speech
async function speakText(text) {
  stopAudioPlayback();

  // Strip code blocks and markdown markers for clear voice read
  const plainText = text
    .replace(/```[\s\S]*?```/g, 'Code block omitted for speech.')
    .replace(/`[^`]+`/g, '')
    .replace(/[*#_~]/g, '')
    .slice(0, 500); // 500 char chunk for responsive audio

  showVisualizer(true);

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: plainText,
        voice: state.activeVoice,
      }),
    });

    const data = await res.json();
    if (data.error) throw new Error(data.error);

    const audioUri = `data:audio/wav;base64,${data.audio}`;
    activeAudioElement = new Audio(audioUri);

    activeAudioElement.onended = () => {
      showVisualizer(false);
    };

    activeAudioElement.onerror = () => {
      showVisualizer(false);
    };

    await activeAudioElement.play();
  } catch (err) {
    console.warn('Backend TTS failed, using browser speech synthesis:', err);
    // Fallback to browser SpeechSynthesis
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(plainText);
      utterance.onend = () => showVisualizer(false);
      utterance.onerror = () => showVisualizer(false);
      window.speechSynthesis.speak(utterance);
    } else {
      showVisualizer(false);
    }
  }
}

function stopAudioPlayback() {
  if (activeAudioElement) {
    activeAudioElement.pause();
    activeAudioElement.currentTime = 0;
    activeAudioElement = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  showVisualizer(false);
}

function showVisualizer(show) {
  state.isPlayingAudio = show;
  audioVisualizerBar.style.display = show ? 'flex' : 'none';
}

function scrollToBottom() {
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showWelcomeCard() {
  const card = document.createElement('div');
  card.className = 'welcome-card';
  card.innerHTML = `
    <div class="welcome-orb"></div>
    <h3>Greetings. I am ANAYA.</h3>
    <p>Your multi-modal intelligence partner. I can converse in real time, analyze attached imagery, synthesize lifelike speech, and generate production code for Web and Android.</p>
    <div class="quick-prompts">
      <button class="quick-chip" data-prompt="Analyze the architecture of our Android + Node.js setup and summarize key advantages.">🏗️ Architecture Overview</button>
      <button class="quick-chip" data-prompt="Write a clean Kotlin Jetpack Compose composable for a sleek chat bubble with copy-to-clipboard.">📱 Jetpack Compose Code</button>
      <button class="quick-chip" data-prompt="Explain quantum computing principles with a crisp everyday analogy.">🔬 Quantum Computing Analogy</button>
    </div>
  `;
  messagesContainer.appendChild(card);

  card.querySelectorAll('.quick-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      promptInput.value = chip.dataset.prompt;
      handleSendMessage();
    });
  });
}

// Start
document.addEventListener('DOMContentLoaded', init);
