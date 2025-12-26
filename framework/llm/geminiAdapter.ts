import { GoogleGenAI, Type, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// ตัวแปรสำหรับจัดการ Singleton Audio Playback
let activeAudioContext: AudioContext | null = null;

// การตอบกลับแบบใช้เหตุผลทั่วไป
export const llmReason = async (prompt: string, systemInstruction: string, responseSchema?: any) => {
  const config: any = { systemInstruction, temperature: 0.2 };
  if (responseSchema) {
    config.responseMimeType = "application/json";
    config.responseSchema = responseSchema;
  }
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config,
  });
  return responseSchema ? JSON.parse(response.text || '{}') : response.text;
};

// gemini-3-flash-preview พร้อมการค้นหาด้วย Google (Grounding)
export const llmSearch = async (prompt: string, systemInstruction: string = "คุณคือผู้วิเคราะห์ตลาดและสื่อสารเป็นภาษาไทย") => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction,
      tools: [{ googleSearch: {} }]
    },
  });

  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || 'แหล่งอ้างอิง',
    uri: chunk.web?.uri || ''
  })).filter((s: any) => s.uri) || [];

  return { text: response.text, sources };
};

// gemini-3-pro-preview พร้อมโหมดการคิดเชิงลึก (Thinking Mode)
export const llmChatWithThinking = async (prompt: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: prompt,
    config: {
      thinkingConfig: { thinkingBudget: 32768 }
    },
  });
  return response.text;
};

// gemini-2.5-flash-lite สำหรับการตอบสนองที่รวดเร็ว
export const llmLite = async (prompt: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-lite-latest",
    contents: prompt,
  });
  return response.text;
};

// หยุดเสียงที่กำลังเล่นอยู่
export const llmStopSpeak = () => {
  if (activeAudioContext) {
    activeAudioContext.close().catch(() => {});
    activeAudioContext = null;
  }
};

// gemini-2.5-flash-preview-tts สำหรับการสร้างเสียงพูด
export const llmSpeak = async (text: string): Promise<void> => {
  try {
    // หยุดเสียงเก่าก่อนเริ่มอันใหม่
    llmStopSpeak();

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      await playAudioFromBase64(base64Audio);
    }
  } catch (e) {
    console.error("TTS Error:", e);
    throw e;
  }
};

// ฟังก์ชันช่วยจัดการเสียง
async function playAudioFromBase64(base64: string): Promise<void> {
  return new Promise(async (resolve, reject) => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      activeAudioContext = ctx;

      const bytes = decodeBase64(base64);
      const buffer = await decodeAudioData(bytes, ctx, 24000, 1);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      
      source.onended = () => {
        if (activeAudioContext === ctx) {
          ctx.close().catch(() => {});
          activeAudioContext = null;
        }
        resolve();
      };
      
      source.start();
    } catch (err) {
      reject(err);
    }
  });
}

function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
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