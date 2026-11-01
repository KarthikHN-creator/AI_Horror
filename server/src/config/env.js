import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({ PORT: z.coerce.number().default(5000), CLIENT_URL: z.string().default('http://localhost:5173'), MONGODB_URI: z.string().optional().default(''), GEMINI_API_KEY: z.string().optional().default(''), GEMINI_TEXT_MODEL: z.string().optional().default(''), GEMINI_IMAGE_MODEL: z.string().optional().default(''), SESSION_COOKIE_NAME: z.string().default('hr_sid'), MOCK_AI: z.string().default('true'), NODE_ENV: z.string().default('development'), DAILY_CASE_LIMIT: z.coerce.number().default(200) });
export const env = schema.parse(process.env);
