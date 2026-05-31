export interface SM2Input {
  easinessFactor: number;
  interval: number;
  repetitions: number;
  score: number;
}

export interface SM2Output {
  easinessFactor: number;
  interval: number;
  repetitions: number;
  nextReviewAt: Date;
  masteryLevel: "unseen" | "learning" | "reviewing" | "mastered";
}

export function calculateNextReview(input: SM2Input): SM2Output {
  const { score } = input;
  let { easinessFactor, interval, repetitions } = input;

  if (score >= 0.6) {
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easinessFactor);
    }
    easinessFactor = easinessFactor + 0.1 - (0.9 - score) * 0.4 - (0.9 - score) * 0.2;
    easinessFactor = Math.max(1.3, easinessFactor);
    repetitions += 1;
  } else {
    interval = 1;
    repetitions = 0;
  }

  let masteryLevel: SM2Output["masteryLevel"];
  if (score < 0.6) {
    masteryLevel = "learning";
  } else if (repetitions === 0) {
    masteryLevel = "learning";
  } else if (repetitions <= 2) {
    masteryLevel = "reviewing";
  } else {
    masteryLevel = "mastered";
  }

  const nextReviewAt = new Date(Date.now() + interval * 24 * 60 * 60 * 1000);

  return { easinessFactor, interval, repetitions, nextReviewAt, masteryLevel };
}
