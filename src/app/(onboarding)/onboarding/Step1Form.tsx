"use client";

import { useActionState, useState } from "react";
import { saveStep1, type Step1State } from "@/server/actions/onboarding";

const GOAL_OPTIONS = [
  "Ace an upcoming exam",
  "Learn a new skill for work",
  "Prepare for a technical interview",
  "Understand a complex topic",
  "Complete a course or curriculum",
  "Build a project from scratch",
  "Other",
] as const;

const inputClass =
  "block w-full rounded-lg border border-input bg-transparent px-4 py-3.5 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";

export function Step1Form({
  defaultName,
  defaultPrimaryGoal = "",
}: {
  defaultName: string;
  defaultPrimaryGoal?: string;
}) {
  const knownOptions = (GOAL_OPTIONS as readonly string[]).slice(0, -1);
  const isKnown = knownOptions.includes(defaultPrimaryGoal);
  const initialGoal = isKnown ? defaultPrimaryGoal : defaultPrimaryGoal ? "Other" : "";
  const initialOther = !isKnown && defaultPrimaryGoal ? defaultPrimaryGoal : "";

  const [state, action, pending] = useActionState<Step1State, FormData>(saveStep1, null);
  const [userSelectedGoal, setUserSelectedGoal] = useState<string | null>(null);
  const [userOtherText, setUserOtherText] = useState<string | null>(null);

  const serverGoalRaw = state && !state.success ? state.values.primaryGoal : null;
  const serverGoal = serverGoalRaw
    ? (GOAL_OPTIONS as readonly string[]).slice(0, -1).includes(serverGoalRaw)
      ? serverGoalRaw
      : "Other"
    : null;
  const serverOther =
    serverGoalRaw && !(GOAL_OPTIONS as readonly string[]).slice(0, -1).includes(serverGoalRaw)
      ? serverGoalRaw
      : null;

  const selectedGoal = userSelectedGoal ?? serverGoal ?? initialGoal;
  const otherText = userOtherText ?? serverOther ?? initialOther;

  const isOther = selectedGoal === "Other";
  const effectiveGoal = isOther ? otherText : selectedGoal;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Let&apos;s get to know you
        </h1>
        <p className="text-muted-foreground">This helps CortexOS tailor your experience.</p>
      </div>

      <form action={action} className="space-y-6">
        <div className="space-y-2">
          <label htmlFor="name" className="block text-sm font-medium text-foreground">
            Your name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            defaultValue={state?.values.name ?? defaultName}
            placeholder="e.g. Alex"
            required
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="primaryGoalSelect" className="block text-sm font-medium text-foreground">
            What&apos;s your primary goal?
          </label>
          <select
            id="primaryGoalSelect"
            value={selectedGoal}
            onChange={(e) => setUserSelectedGoal(e.target.value)}
            required
            className={inputClass}
            style={{ cursor: "pointer" }}
          >
            <option value="" disabled>
              Select a goal…
            </option>
            {GOAL_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          {isOther && (
            <input
              type="text"
              placeholder="Describe your goal (max 100 chars)"
              maxLength={100}
              value={otherText}
              onChange={(e) => setUserOtherText(e.target.value)}
              required
              className={inputClass}
            />
          )}

          <input type="hidden" name="primaryGoal" value={effectiveGoal} />
        </div>

        {state?.error && (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-8 cursor-pointer w-full rounded-lg bg-primary px-6 py-3.5 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          Continue
        </button>
      </form>
    </div>
  );
}
