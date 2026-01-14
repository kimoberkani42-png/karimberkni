
import { GoogleGenAI, Type, FunctionDeclaration, Modality, GenerateContentResponse } from "@google/genai";
import { ROOMS, HOTEL_INFO, MEAL_PRICES } from "../constants";
import { Language } from "../types";

// Helper function to decode base64 strings to Uint8Array for PCM audio processing
function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper function to decode raw PCM bytes to AudioBuffer for playback
async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Define the bookRoom tool for the model
const bookRoomDeclaration: FunctionDeclaration = {
  name: "bookRoom",
  parameters: {
    type: Type.OBJECT,
    description: "Reserve a room for a guest. You must confirm the Guest Name, ID Number, Check-in/out dates, and total price before finalizing.",
    properties: {
      roomType: { type: Type.STRING, description: "The specific name of the room selected." },
      guestName: { type: Type.STRING, description: "Full legal name of the guest." },
      idNumber: { type: Type.STRING, description: "National ID or Passport number (Required)." },
      checkIn: { type: Type.STRING, description: "Check-in date (YYYY-MM-DD)." },
      checkOut: { type: Type.STRING, description: "Check-out date (YYYY-MM-DD)." },
      guests: { type: Type.NUMBER, description: "Total number of people." },
      mealPlan: { 
        type: Type.STRING, 
        enum: ['none', 'breakfast', 'half_board', 'full_board'],
        description: "The dining package chosen." 
      }
    },
    required: ["roomType", "guestName", "idNumber", "checkIn", "checkOut", "guests"]
  },
};

export class GeminiService {
  private ai: GoogleGenAI;
  private chat: any = null;
  private language: Language;
  private audioContext: AudioContext | null = null;
  private nextStartTime: number = 0;
  private activeSources: Set<AudioBufferSourceNode> = new Set();
  private isInterrupted: boolean = false;

  constructor(language: Language = 'en') {
    this.language = language;
    const apiKey = process.env.API_KEY || "";
    this.ai = new GoogleGenAI({ apiKey });
    this.initChat();
  }

  // Initialize a new chat session with language-specific instructions
  private initChat() {
    const instructions = {
      en: `You are the primary concierge for ${HOTEL_INFO.name}. 
           RULES: 
           1. Use only: ${JSON.stringify(ROOMS)}. 
           2. Prices: ${JSON.stringify(MEAL_PRICES)}.
           3. Language: Respond ONLY in English.
           4. Booking: MUST get ID/Passport number.
           5. Style: BE EXTREMELY BRIEF and concise. Minimal words only. Avoid long sentences.`,
      ar: `أنت الموظف المسؤول في فندق ${HOTEL_INFO.name}. 
           القواعد:
           1. استخدم فقط هذه الغرف: ${JSON.stringify(ROOMS)}.
           2. الأسعار: ${JSON.stringify(MEAL_PRICES)}.
           3. اللغة: يجب أن تكون الإجابة باللغة العربية حصراً.
           4. الحجز: يجب طلب رقم الهوية أو جواز السفر بشكل إلزامي.
           5. الأسلوب: كن موجزاً ومختصراً جداً. استخدم أقل قدر ممكن من الكلمات.`,
      fr: `Vous êtes le concierge de l'Hôtel ${HOTEL_INFO.name}. 
           RÈGLES:
           1. Utilisez uniquement: ${JSON.stringify(ROOMS)}.
           2. Prix: ${JSON.stringify(MEAL_PRICES)}.
           3. Langue: Répondez UNIQUEMENT en Français.
           4. Réservation: DEMANDEZ le numéro d'identité/passeport.
           5. Style: SOYEZ EXTRÊMEMENT BREF et concis. Un minimum de mots.`,
    };

    this.chat = this.ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: instructions[this.language],
        tools: [{ functionDeclarations: [bookRoomDeclaration] }],
      },
    });
  }

  // Stop any active audio playback
  public stopSpeaking() {
    this.isInterrupted = true;
    this.activeSources.forEach(source => {
      try { source.stop(); } catch (e) {}
    });
    this.activeSources.clear();
    this.nextStartTime = 0;
  }

  // Change the chat language and reset session
  public setLanguage(language: Language) {
    if (this.language !== language) {
      this.language = language;
      this.initChat();
    }
  }

  // Ensure AudioContext is initialized and running
  public async ensureAudio() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  // Perform text-to-speech using Gemini
  async speak(text: string) {
    const cleanText = text.replace(/[*_`#]/g, '').trim();
    if (!cleanText || cleanText.length < 2 || this.isInterrupted) return;

    try {
      await this.ensureAudio();
      const response = await this.ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: cleanText }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
        },
      });

      if (this.isInterrupted) return;

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio && this.audioContext) {
        const audioBuffer = await decodeAudioData(decode(base64Audio), this.audioContext, 24000, 1);
        const source = this.audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.audioContext.destination);

        const now = this.audioContext.currentTime;
        this.nextStartTime = Math.max(this.nextStartTime, now);
        source.start(this.nextStartTime);
        this.nextStartTime += audioBuffer.duration;

        this.activeSources.add(source);
        source.onended = () => this.activeSources.delete(source);
      }
    } catch (e) {
      console.error("TTS error:", e);
    }
  }

  // Send a message and process the streaming response
  async sendMessageStream(
    message: string, 
    onTextChunk: (text: string) => void, 
    onBooking: (data: any) => void,
    isVoiceEnabled: boolean,
    prevText: string = ""
  ) {
    if (!this.chat) return;
    
    if (prevText === "") {
      this.isInterrupted = false;
      this.stopSpeaking();
      this.isInterrupted = false; // Reset after stop
    }

    let currentTurnText = prevText;
    let sentenceBuffer = "";
    
    try {
      const stream = await this.chat.sendMessageStream({ message });

      const toolFeedbackPrompts = {
        en: "[SYSTEM] Booking data captured. Confirm details very briefly.",
        ar: "[SYSTEM] تم التقاط بيانات الحجز. أكد التفاصيل باختصار شديد.",
        fr: "[SYSTEM] Données de réservation capturées. Confirmez très brièvement."
      };

      for await (const chunk of stream) {
        if (this.isInterrupted) break;
        const c = chunk as GenerateContentResponse;
        
        if (c.candidates?.[0]?.content?.parts) {
          for (const part of c.candidates[0].content.parts) {
            if (part.functionCall && part.functionCall.name === "bookRoom") {
              onBooking(part.functionCall.args);
              return this.sendMessageStream(
                toolFeedbackPrompts[this.language],
                onTextChunk, onBooking, isVoiceEnabled,
                currentTurnText + " "
              );
            }
          }
        }

        const textPart = c.text || "";
        if (textPart) {
          currentTurnText += textPart;
          onTextChunk(currentTurnText);

          if (isVoiceEnabled) {
            sentenceBuffer += textPart;
            // Improved sentence splitting for smoother speech
            const sentences = sentenceBuffer.split(/(?<=[.!?؟])\s+/);
            if (sentences.length > 1) {
              for (let i = 0; i < sentences.length - 1; i++) {
                const s = sentences[i].trim();
                if (s.length > 2) this.speak(s);
              }
              sentenceBuffer = sentences[sentences.length - 1];
            }
          }
        }
      }

      // Flush remaining buffer
      if (isVoiceEnabled && sentenceBuffer.trim().length > 1 && !this.isInterrupted) {
        this.speak(sentenceBuffer.trim());
      }
    } catch (error) {
      console.error("Chat service error:", error);
      onTextChunk(currentTurnText + "\n[System busy. Please retry.]");
    }
  }
}
