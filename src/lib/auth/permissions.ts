export const LIMITS = {
  free: {
    maxSubjects: 2,
    maxImportsPerMonth: 3,
  },
  pro: {
    maxSubjects: Infinity,
    maxImportsPerMonth: Infinity,
  },
} as const;

export function canCreateSubject(tier: "free" | "pro", currentSubjectCount: number): boolean {
  return currentSubjectCount < LIMITS[tier].maxSubjects;
}

export function canImport(tier: "free" | "pro", importsThisMonth: number): boolean {
  return importsThisMonth < LIMITS[tier].maxImportsPerMonth;
}

export function isPro(tier: "free" | "pro"): boolean {
  return tier === "pro";
}
