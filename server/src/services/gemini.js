import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { buildBlueprintPrompt } from '../prompts/blueprint.js';
const types = ['spirit', 'cult', 'hoax', 'cursed_object'];
export async function generateBlueprint({ scenario, difficulty, calmMode }) {
  if (!env.GEMINI_API_KEY || !env.GEMINI_TEXT_MODEL) throw new Error('Gemini text model is not configured.');
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const trueSourceType = types[Math.floor(Math.random() * types.length)];
  const prompt = buildBlueprintPrompt({ scenario, difficulty, calmMode, trueSourceType, theoryCount: difficulty === 'hard' ? 5 : 4 });
  const response = await ai.models.generateContent({ model: env.GEMINI_TEXT_MODEL, contents: prompt, config: { responseMimeType: 'application/json', temperature: 1 } });
  return { raw: response.text, trueSourceType };
}
