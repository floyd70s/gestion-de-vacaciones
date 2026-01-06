
import { GoogleGenAI, Type } from "@google/genai";
import { AppState, CoverageReport } from "../types";

// Always use process.env.API_KEY directly for initialization
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeCoverage(state: AppState): Promise<CoverageReport> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Analyze the following team vacation schedule.
    Team: ${JSON.stringify(state.team)}
    Vacations: ${JSON.stringify(state.vacations)}
    
    Tasks:
    1. Identify critical overlaps where a person and their primary backup are both on vacation at the same time.
    2. Assess general coverage for each month.
    3. Suggest improvements or highlight specific risk dates.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            risks: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["summary", "risks", "recommendations"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    return result as CoverageReport;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      summary: "Could not analyze schedule at this time.",
      risks: ["API Error: Please check your configuration."],
      recommendations: []
    };
  }
}
