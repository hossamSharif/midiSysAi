
import { GoogleGenAI, Type } from "@google/genai";
import { ClinicState } from "../types";

// Always use process.env.API_KEY directly as per guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getFinancialInsights = async (state: ClinicState) => {
  try {
    const prompt = `
      As a clinic financial analyst, analyze this data:
      Total Cash: ${state.balanceCash}
      Total Bank: ${state.balanceBank}
      Invoices: ${state.invoices.length}
      Total Expenses: ${state.expenses.reduce((acc, e) => acc + e.amount, 0)}
      Doctors: ${state.doctors.length}
      
      Provide a brief 3-sentence summary of the financial health and one actionable recommendation.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    // Use .text property directly
    return response.text || "Unable to generate insights at this time.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "AI assistant is currently offline.";
  }
};