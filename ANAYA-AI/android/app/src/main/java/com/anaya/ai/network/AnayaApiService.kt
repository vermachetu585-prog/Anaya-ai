package com.anaya.ai.network

import com.google.gson.annotations.SerializedName
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import java.util.concurrent.TimeUnit

// Data models
data class MessageDto(
    @SerializedName("role") val role: String,
    @SerializedName("content") val content: String
)

data class ImageDto(
    @SerializedName("data") val data: String, // base64
    @SerializedName("mimeType") val mimeType: String
)

data class ChatRequest(
    @SerializedName("messages") val messages: List<MessageDto>,
    @SerializedName("persona") val persona: String = "balanced",
    @SerializedName("image") val image: ImageDto? = null
)

data class ChatResponse(
    @SerializedName("role") val role: String,
    @SerializedName("content") val content: String,
    @SerializedName("error") val error: String? = null
)

data class TtsRequest(
    @SerializedName("text") val text: String,
    @SerializedName("voice") val voice: String = "Kore"
)

data class TtsResponse(
    @SerializedName("audio") val audio: String, // base64 WAV
    @SerializedName("mimeType") val mimeType: String,
    @SerializedName("voice") val voice: String,
    @SerializedName("error") val error: String? = null
)

data class HealthResponse(
    @SerializedName("status") val status: String,
    @SerializedName("service") val service: String,
    @SerializedName("geminiConfigured") val geminiConfigured: Boolean
)

interface AnayaApiService {
    @GET("api/health")
    suspend fun checkHealth(): Response<HealthResponse>

    @POST("api/chat")
    suspend fun sendChatMessage(@Body request: ChatRequest): Response<ChatResponse>

    @POST("api/tts")
    suspend fun synthesizeSpeech(@Body request: TtsRequest): Response<TtsResponse>

    companion object {
        // Default local Android emulator host (10.0.2.2 maps to host machine localhost)
        // Or set to your Cloud Run / public backend URL
        var BASE_URL = "http://10.0.2.2:5000/"

        fun create(baseUrl: String = BASE_URL): AnayaApiService {
            val logging = HttpLoggingInterceptor().apply {
                level = HttpLoggingInterceptor.Level.BODY
            }

            val client = OkHttpClient.Builder()
                .connectTimeout(30, TimeUnit.SECONDS)
                .readTimeout(60, TimeUnit.SECONDS)
                .addInterceptor(logging)
                .build()

            return Retrofit.Builder()
                .baseUrl(baseUrl)
                .client(client)
                .addConverterFactory(GsonConverterFactory.create())
                .build()
                .create(AnayaApiService::class.java)
        }
    }
}
