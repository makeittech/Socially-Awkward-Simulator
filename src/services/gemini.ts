import { GoogleGenAI, Type } from "@google/genai";
import { Message, Scenario } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

async function withRetry<T>(fn: () => Promise<T>, retries = 2, delay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (e: any) {
    const isRateLimit = e?.message?.includes('429') || e?.status === 429;
    if (retries > 0 && isRateLimit) {
      console.warn(`API rate limited, retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return withRetry(fn, retries - 1, delay * 2);
    }
    throw e;
  }
}

const ttsCache = new Map<string, string>();

async function fetchTTSWithRetry(text: string, voiceName: string): Promise<string | null | undefined> {
  const cacheKey = `${voiceName}:${text}`;
  if (ttsCache.has(cacheKey)) {
    return ttsCache.get(cacheKey);
  }

  try {
    const data = await withRetry(async () => {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });
      return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    }, 1, 500);

    if (data) {
      ttsCache.set(cacheKey, data);
    }
    return data;
  } catch (e: any) {
    // If we're out of quota, we just return null and let the app continue without audio
    return null;
  }
}

export async function generateTTS(text: string, voiceName: string) {
  return await fetchTTSWithRetry(text, voiceName);
}

export async function getNPCResponse(
  scenario: Scenario,
  history: Message[],
  currentAwkwardness: number
) {
  const systemInstruction = `
    You are an NPC in a "Socially Awkward Simulator". 
    Current Scenario: ${scenario.title} - ${scenario.description}
    Your Name: ${scenario.npcName}
    Your Role: ${scenario.npcRole}
    
    Rules:
    1. Respond as the NPC would in this awkward situation.
    2. Be realistic, slightly uncomfortable, and reactive to the user's input.
    3. You must also provide an "awkwardnessDelta" (integer between -15 and +20) based on how awkward the user's last message was.
    4. Provide an "internalThought" which is what the NPC is thinking but not saying.
    5. If the total awkwardness (current: ${currentAwkwardness} + delta) reaches 100, the simulation ends in "Social Death".
    6. If the user successfully navigates the situation, you can lower the awkwardness.
    
    Output format MUST be JSON.
  `;

  const response = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: history.map(m => ({
      role: m.role,
      parts: [{ text: m.text }]
    })),
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING, description: "The NPC's spoken response" },
          awkwardnessDelta: { type: Type.INTEGER, description: "Change in awkwardness level" },
          internalThought: { type: Type.STRING, description: "What the NPC is actually thinking" },
          isGameOver: { type: Type.BOOLEAN, description: "True if the situation has become unsalvageable" },
          feedback: { type: Type.STRING, description: "Brief feedback on the user's social skill if the game ends" }
        },
        required: ["text", "awkwardnessDelta", "internalThought"]
      }
    }
  }));

  try {
    const json = JSON.parse(response.text || '{}');
    const audioData = await generateTTS(json.text, scenario.voiceName);
    return { ...json, audioData };
  } catch (e) {
    console.error("Failed to parse AI response", e);
    return {
      text: "...",
      awkwardnessDelta: 5,
      internalThought: "This is getting weird.",
      audioData: null
    };
  }
}

export async function getHelpAdvice(
  scenario: Scenario,
  history: Message[],
  currentAwkwardness: number
) {
  const systemInstruction = `
    You are an expert social coach observing a "Socially Awkward Simulator".
    Current Scenario: ${scenario.title} - ${scenario.description}
    NPC Name: ${scenario.npcName}
    NPC Role: ${scenario.npcRole}
    Current Awkwardness Level: ${currentAwkwardness}/100
    
    The user is struggling and has asked for help. 
    Analyze the conversation history and provide a short, actionable piece of advice (1-2 sentences) on what the user should say or do next to defuse the tension and lower the awkwardness.
    Do not write the exact script for them, but give them a strong hint or strategy.
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: history.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      })),
      config: {
        systemInstruction,
      }
    }));
    return response.text || "Try to acknowledge the awkwardness playfully or change the subject to something neutral.";
  } catch (e) {
    console.error("Failed to get help advice", e);
    return "Take a deep breath. Try asking a simple, open-ended question to shift the focus.";
  }
}
