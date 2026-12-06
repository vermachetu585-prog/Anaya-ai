package com.anaya.ai.viewmodel

import android.content.Context
import android.media.MediaPlayer
import android.util.Base64
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.anaya.ai.network.AnayaApiService
import com.anaya.ai.network.ChatRequest
import com.anaya.ai.network.ImageDto
import com.anaya.ai.network.MessageDto
import com.anaya.ai.network.TtsRequest
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.io.File
import java.io.FileOutputStream

data class ChatMessage(
    val id: String = java.util.UUID.randomUUID().toString(),
    val role: String,
    val content: String,
    val timestamp: Long = System.currentTimeMillis(),
    val imageBase64: String? = null
)

data class UiState(
    val messages: List<ChatMessage> = emptyList(),
    val isLoading: Boolean = false,
    val activePersona: String = "balanced",
    val activeVoice: String = "Kore",
    val isSpeaking: Boolean = false,
    val backendUrl: String = AnayaApiService.BASE_URL,
    val errorMessage: String? = null
)

class AnayaViewModel : ViewModel() {

    private val _uiState = MutableStateFlow(UiState())
    val uiState: StateFlow<UiState> = _uiState.asStateFlow()

    private var apiService = AnayaApiService.create()
    private var mediaPlayer: MediaPlayer? = null

    init {
        // Welcome initial greeting
        _uiState.value = _uiState.value.copy(
            messages = listOf(
                ChatMessage(
                    role = "assistant",
                    content = "Hello! I am ANAYA, your multi-modal AI companion. How can I assist your workflow today?"
                )
            )
        )
    }

    fun updateBackendUrl(newUrl: String) {
        val sanitized = if (newUrl.endsWith("/")) newUrl else "$newUrl/"
        AnayaApiService.BASE_URL = sanitized
        apiService = AnayaApiService.create(sanitized)
        _uiState.value = _uiState.value.copy(backendUrl = sanitized)
    }

    fun setPersona(persona: String) {
        _uiState.value = _uiState.value.copy(activePersona = persona)
    }

    fun setVoice(voice: String) {
        _uiState.value = _uiState.value.copy(activeVoice = voice)
    }

    fun sendMessage(text: String, imageBase64: String? = null, mimeType: String = "image/jpeg", context: Context? = null) {
        if (text.isBlank() && imageBase64 == null) return

        val userMessage = ChatMessage(
            role = "user",
            content = text,
            imageBase64 = imageBase64
        )

        val updatedList = _uiState.value.messages + userMessage
        _uiState.value = _uiState.value.copy(
            messages = updatedList,
            isLoading = true,
            errorMessage = null
        )

        viewModelScope.launch {
            try {
                val dtos = updatedList.map { MessageDto(role = it.role, content = it.content) }
                val imageDto = if (imageBase64 != null) ImageDto(data = imageBase64, mimeType = mimeType) else null

                val request = ChatRequest(
                    messages = dtos,
                    persona = _uiState.value.activePersona,
                    image = imageDto
                )

                val response = apiService.sendChatMessage(request)
                if (response.isSuccessful && response.body() != null) {
                    val reply = response.body()!!.content
                    val assistantMsg = ChatMessage(role = "assistant", content = reply)
                    _uiState.value = _uiState.value.copy(
                        messages = _uiState.value.messages + assistantMsg,
                        isLoading = false
                    )

                    // Auto-synthesize speech if context available
                    if (context != null) {
                        speakText(reply, context)
                    }
                } else {
                    val err = response.errorBody()?.string() ?: "Network error"
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        errorMessage = "Error: $err"
                    )
                }
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    isLoading = false,
                    errorMessage = e.localizedMessage ?: "Failed to connect to backend"
                )
            }
        }
    }

    fun speakText(text: String, context: Context) {
        val cleanText = text
            .replace(Regex("```[\\s\\S]*?```"), "Code omitted for speech.")
            .replace(Regex("[*#_`]"), "")
            .take(400)

        viewModelScope.launch {
            try {
                stopSpeech()
                val request = TtsRequest(text = cleanText, voice = _uiState.value.activeVoice)
                val response = apiService.synthesizeSpeech(request)
                if (response.isSuccessful && response.body()?.audio != null) {
                    val base64 = response.body()!!.audio
                    val audioBytes = Base64.decode(base64, Base64.DEFAULT)

                    val tempAudioFile = File.createTempFile("anaya_voice", ".wav", context.cacheDir)
                    FileOutputStream(tempAudioFile).use { it.write(audioBytes) }

                    mediaPlayer = MediaPlayer().apply {
                        setDataSource(tempAudioFile.absolutePath)
                        prepare()
                        setOnCompletionListener {
                            _uiState.value = _uiState.value.copy(isSpeaking = false)
                            tempAudioFile.delete()
                        }
                        start()
                    }
                    _uiState.value = _uiState.value.copy(isSpeaking = true)
                }
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(isSpeaking = false)
            }
        }
    }

    fun stopSpeech() {
        mediaPlayer?.let {
            if (it.isPlaying) {
                it.stop()
            }
            it.release()
        }
        mediaPlayer = null
        _uiState.value = _uiState.value.copy(isSpeaking = false)
    }

    fun clearHistory() {
        stopSpeech()
        _uiState.value = _uiState.value.copy(messages = emptyList(), errorMessage = null)
    }

    override fun onCleared() {
        super.onCleared()
        stopSpeech()
    }
}
