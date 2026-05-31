import { z } from "zod";

export const conceptSchema = z.object({
  title: z.string().min(3).max(100),
  explanation: z.string().min(50).max(1000),
  orderIndex: z.number().int().min(0),
  estimatedMinutes: z.number().int().min(5).max(480),
});

export const roadmapSchema = z.object({
  title: z.string().min(5).max(150),
  estimatedWeeks: z.number().int().min(1).max(52),
  concepts: z.array(conceptSchema).min(3).max(30),
});

export type RoadmapOutput = z.infer<typeof roadmapSchema>;
