import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, Budget } from "../types";

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY});

export async function getFinancialInsights(transactions: Transaction[], budgets: Budget[]) {
  const model = "gemini-3-flash-preview";
  
  const summary = transactions.map(t => ({
    amount: t.amount,
    category: t.category,
    type: t.type,
    date: t.date.toDate().toISOString().split('T')[0]
  }));

  const budgetSummary = budgets.map(b => ({
    category: b.category,
    limit: b.limit,
    month: b.month
  }));

  const prompt = `
    Analyze these financial transactions and budgets:
    Transactions: ${JSON.stringify(summary)}
    Budgets: ${JSON.stringify(budgetSummary)}
    
    Provide 3 concise, actionable financial insights or warnings. 
    Focus on spending trends, category dominance, and budget adherence.
    Keep each insight under 15 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("AI Insights Error:", error);
    return ["Unable to generate insights at this time."];
  }
}

export async function chatWithAssistant(message: string, transactions: Transaction[], history: { role: 'user' | 'model', text: string }[]) {
  const model = "gemini-3-flash-preview";
  
  const summary = transactions.map(t => ({
    amount: t.amount,
    category: t.category,
    type: t.type,
    date: t.date.toDate().toISOString().split('T')[0]
  }));

  const systemInstruction = `
    You are FinVision AI, a premium financial assistant. 
    You have access to the user's transaction history: ${JSON.stringify(summary)}.
    Provide helpful, concise, and professional financial advice.
    If asked about spending, use the provided data to give specific answers.
    Keep responses short and impactful.
  `;

  try {
    const chat = ai.chats.create({
      model,
      config: { systemInstruction }
    });

    // Reconstruct history
    // Note: sendMessage only takes message, so we might need to handle history differently if needed
    // but for simplicity we'll just send the current message with context in system instruction
    const response = await chat.sendMessage({ message });
    return response.text;
  } catch (error) {
    console.error("AI Chat Error:", error);
    return "I'm sorry, I'm having trouble connecting right now.";
  }
}

export async function predictNextMonthSpending(transactions: Transaction[]) {
  const model = "gemini-3-flash-preview";
  
  const summary = transactions.map(t => ({
    amount: t.amount,
    category: t.category,
    type: t.type,
    date: t.date.toDate().toISOString().split('T')[0]
  }));

  const prompt = `
    Based on these transactions: ${JSON.stringify(summary)}
    Predict the total spending for next month.
    Provide a single number and a one-sentence justification.
    Return as JSON: { "prediction": number, "justification": string }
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
            prediction: { type: Type.NUMBER },
            justification: { type: Type.STRING }
          },
          required: ["prediction", "justification"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("AI Prediction Error:", error);
    return null;
  }
}
