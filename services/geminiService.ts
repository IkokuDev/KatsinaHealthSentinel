import { GoogleGenAI } from "@google/genai";
import { WeeklyRecord, DiseaseType } from "../types";

const API_KEY = process.env.API_KEY || ''; // Fallback handled in logic

// We format the data into a string summary to save tokens
const formatDataForPrompt = (lgaName: string, disease: string, records: WeeklyRecord[]) => {
  const recent = records.slice(-8); // Last 8 weeks
  let summary = `Epidemiological Report for ${lgaName} (${disease}):\n`;
  recent.forEach(r => {
    summary += `Week ${r.week}/${r.year}: ${r.cases} cases, Rain: ${r.rainfall_mm}mm, Temp: ${r.avg_temp_c}C\n`;
  });
  return summary;
};

export const getOutbreakAnalysis = async (lgaName: string, disease: DiseaseType, records: WeeklyRecord[]): Promise<string> => {
  if (!API_KEY) {
    return "Demo Mode: API Key not found. Gemini would analyze the recent spike in cases (Week 48-52) correlating with high humidity, suggesting a 75% probability of continued outbreak without intervention.";
  }

  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const dataSummary = formatDataForPrompt(lgaName, disease, records);
    
    const prompt = `
      You are an expert public health epidemiologist analyzing disease surveillance data in Katsina State, Nigeria.
      
      Analyze the following data:
      ${dataSummary}
      
      Task:
      1. Identify any concerning trends or potential outbreaks.
      2. Correlate case counts with environmental factors (Rainfall, Temp) if apparent.
      3. Recommend 2 immediate public health interventions specific to ${disease}.
      
      Keep the response concise (under 150 words) and actionable.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Analysis could not be generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error connecting to AI service. Please check your network or API quota.";
  }
};