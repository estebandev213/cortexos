export function buildRoadmapPrompt(params: {
  content: string;
  primaryGoal: string;
  subjectTitle: string;
  weeklyHours: number;
}): string {
  const truncatedContent = params.content.slice(0, 8000);

  return `You are an expert learning architect. Your task is to analyze learning material and produce a structured, personalized roadmap.

Subject: ${params.subjectTitle}
Learner's primary goal: ${params.primaryGoal}
Weekly hours available: ${params.weeklyHours}

Source material (may be truncated):
---
${truncatedContent}
---

Instructions:
- Extract only the KEY concepts from the material — not every detail, only what truly matters for the learner's goal
- Order concepts from most foundational to most advanced
- Calibrate estimatedWeeks based on the weekly hours available and concept count
- Write explanations that are clear and concise — a motivated beginner should understand them
- Choose a roadmap title that reflects the subject and goal
- Return ONLY valid JSON. No markdown, no code blocks, no commentary — just raw JSON

Required JSON shape:
{
  "title": "string (5-150 chars)",
  "estimatedWeeks": number (1-52),
  "concepts": [
    {
      "title": "string (3-100 chars)",
      "explanation": "string (50-1000 chars)",
      "orderIndex": number (starting at 0),
      "estimatedMinutes": number (5-480)
    }
  ]
}

Produce between 3 and 30 concepts. Return the JSON now.`;
}
