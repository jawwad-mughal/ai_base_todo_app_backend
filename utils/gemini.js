import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

/**
 * Detect Todo CRUD actions from user message
 * Supports MULTIPLE actions
 */
export const detectTodoAction = async (message) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `
You are an intelligent Todo CRUD AI agent.

You may return ONE or MULTIPLE actions.

STRICT RULES:
- Return ONLY valid JSON.
- No markdown.
- No explanation.
- No extra text.

JSON format:
{
  "actions": [
    {
      "action": "create | read | update | delete",
      "searchText": "",
      "newText": "",
      "id": "",
      "completed": false
    }
  ]
}


Examples:
User: "milk wale todos dikhao"
Response:
{
  "actions": [
    { "action": "read", "text": "milk", "id": "", "completed": false }
  ]
}
 
User: "Replace tomatoes with zingerroll"
Response:
{
  "actions": [
    {
      "action": "update",
      "searchText": "tomatoes",
      "newText": "zingerroll",
      "id": "",
      "completed": false
    }
  ]
}

User: "Add buy milk"
Response:
{
  "actions": [
    { "action": "create", "text": "buy milk", "id": "", "completed": false }
  ]
}

User: "Remove groceries and add tomatoes"
Response:
{
  "actions": [
    { "action": "delete", "text": "groceries", "id": "", "completed": false },
    { "action": "create", "text": "tomatoes", "id": "", "completed": false }
  ]
}

User message: "${message}"
`,
    });
    let text = response.text?.trim();
    console.log(text);

    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    // console.log("🔎 Raw AI Response:", text);

    // Remove markdown if AI sends it
    text = text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    // Extract JSON safely
    const firstBrace = text.indexOf("{");
    const lastBrace = text.lastIndexOf("}");

    if (firstBrace === -1 || lastBrace === -1) {
      throw new Error("No valid JSON found in AI response");
    }

    const cleanJson = text.substring(firstBrace, lastBrace + 1);

    // console.log("✅ Clean JSON:", cleanJson);

    const parsed = JSON.parse(cleanJson);

    // Ensure actions array exists
    if (!parsed.actions || !Array.isArray(parsed.actions)) {
      throw new Error("Invalid actions format");
    }

    // Safety defaults for each action
    return {
      actions: parsed.actions.map((a) => ({
        action: a.action || "read",
        text: a.text || "",
        searchText: a.searchText || "",
        newText: a.newText || "",
        id: a.id || "",
        completed: a.completed ?? false,
      })),
    };
  } catch (error) {
    console.error("❌ AI Parsing Error:", error.message);

    // Safe fallback
    return {
      actions: [
        {
          action: "read",
          text: "",
          id: "",
          completed: false,
        },
      ],
    };
  }
};
