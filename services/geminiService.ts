import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';

let ai: GoogleGenAI | null = null;
function getClient(): GoogleGenAI | null {
  if (!apiKey) return null;
  if (!ai) {
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
}

export const simulateAgentResponse = async (
  message: string,
  systemInstruction: string,
  modelName: string = 'gemini-3-flash-preview'
): Promise<string> => {
  const client = getClient();
  if (!client) {
    return "Error: API Key not configured in environment.";
  }

  try {
    const response = await client.models.generateContent({
      model: modelName,
      contents: message,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.9,
      }
    });

    return response.text || "I am speechless.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error: Could not simulate agent response. Please check logs.";
  }
};

export const generateAgentAvatar = async (prompt: string): Promise<string | null> => {
  const client = getClient();
  if (!client) {
    console.error("API Key missing");
    return null;
  }

  try {
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }]
      },
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    console.error("Avatar Generation Error:", error);
    return null;
  }
};
