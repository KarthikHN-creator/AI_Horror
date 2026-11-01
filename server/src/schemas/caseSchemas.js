import { z } from 'zod';
export const createCaseSchema = z.object({ scenario: z.string().trim().min(20).max(500), difficulty: z.enum(['easy', 'medium', 'hard']), calmMode: z.boolean().default(false) });
export const accuseSchema = z.object({ theoryId: z.string().min(1), reasoning: z.string().trim().min(10).max(500) });
