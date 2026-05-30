import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { usersTable } from "@/lib/db/schema";
import { StepIndicator } from "@/components/features/onboarding/StepIndicator";
import { saveStep1, saveStep2, saveStep3, skipOnboarding } from "@/server/actions/onboarding";

type SearchParams = Promise<{ step?: string; subjectId?: string; error?: string }>;

export default async function OnboardingPage({ searchParams }: { searchParams: SearchParams }) {
  const { step: stepParam, subjectId, error } = await searchParams;
  const step = Number(stepParam ?? "1") as 1 | 2 | 3;
  const validStep = ([1, 2, 3] as const).includes(step as 1 | 2 | 3) ? step : 1;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [dbUser] = await db
    .select({ name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.id, user.id));

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-lg space-y-10">
        <StepIndicator currentStep={validStep} />

        {validStep === 1 && (
          <Step1Form defaultName={dbUser?.name ?? ""} error={error} action={saveStep1} />
        )}
        {validStep === 2 && <Step2Form error={error} action={saveStep2} />}
        {validStep === 3 && (
          <Step3Form
            subjectId={subjectId ?? ""}
            error={error}
            saveAction={saveStep3}
            skipAction={skipOnboarding}
          />
        )}
      </div>
    </main>
  );
}

function Step1Form({
  defaultName,
  error,
  action,
}: {
  defaultName: string;
  error?: string;
  action: (formData: FormData) => Promise<void>;
}) {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Let&apos;s get to know you
        </h1>
        <p className="text-muted-foreground">This helps CortexOS tailor your experience.</p>
      </div>

      <form action={action} className="space-y-6">
        <Field label="Your name" htmlFor="name">
          <input
            id="name"
            name="name"
            type="text"
            defaultValue={defaultName}
            placeholder="e.g. Alex"
            required
            className={inputClass}
          />
        </Field>

        <Field label="What's your primary goal?" htmlFor="primaryGoal">
          <input
            id="primaryGoal"
            name="primaryGoal"
            type="text"
            placeholder="e.g. Ace my algorithms exam"
            required
            className={inputClass}
          />
        </Field>

        {error && <ErrorMessage>{error}</ErrorMessage>}

        <PrimaryButton>Continue →</PrimaryButton>
      </form>
    </div>
  );
}

function Step2Form({
  error,
  action,
}: {
  error?: string;
  action: (formData: FormData) => Promise<void>;
}) {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Set up your learning
        </h1>
        <p className="text-muted-foreground">Tell us what you&apos;re studying.</p>
      </div>

      <form action={action} className="space-y-6">
        <Field label="Subject" htmlFor="subjectTitle">
          <input
            id="subjectTitle"
            name="subjectTitle"
            type="text"
            placeholder="e.g. Python, Calculus, IELTS"
            required
            className={inputClass}
          />
        </Field>

        <Field label="Description (optional)" htmlFor="subjectDescription">
          <input
            id="subjectDescription"
            name="subjectDescription"
            type="text"
            placeholder="e.g. Exam prep for December"
            className={inputClass}
          />
        </Field>

        <Field label="Hours available per week" htmlFor="weeklyHoursAvailable">
          <input
            id="weeklyHoursAvailable"
            name="weeklyHoursAvailable"
            type="number"
            min={1}
            max={40}
            placeholder="e.g. 10"
            required
            className={inputClass}
          />
        </Field>

        {error && <ErrorMessage>{error}</ErrorMessage>}

        <div className="flex flex-col gap-3">
          <PrimaryButton>Continue →</PrimaryButton>
          <BackLink href="/onboarding?step=1" />
        </div>
      </form>
    </div>
  );
}

function Step3Form({
  subjectId,
  error,
  saveAction,
  skipAction,
}: {
  subjectId: string;
  error?: string;
  saveAction: (formData: FormData) => Promise<void>;
  skipAction: () => Promise<void>;
}) {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Import your material
        </h1>
        <p className="text-muted-foreground">Give CortexOS something to work with.</p>
      </div>

      <div className="space-y-6">
        {error && <ErrorMessage>{error}</ErrorMessage>}

        <SourceTypeSelector subjectId={subjectId} action={saveAction} />

        <div className="flex flex-col gap-3">
          <BackLink href="/onboarding?step=2" />
          <form action={skipAction}>
            <button
              type="submit"
              className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              Skip for now
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function SourceTypeSelector({
  subjectId,
  action,
}: {
  subjectId: string;
  action: (formData: FormData) => Promise<void>;
}) {
  const options = [
    { type: "pdf", label: "Upload PDF", description: "Upload a PDF document" },
    { type: "text", label: "Paste text", description: "Paste notes or excerpts" },
    { type: "url", label: "Paste URL", description: "Link to an article or page" },
  ] as const;

  return (
    <div className="space-y-4">
      {options.map(({ type, label, description }) => (
        <details key={type} className="group rounded-lg border border-border">
          <summary className="flex cursor-pointer select-none items-center justify-between px-5 py-4 text-foreground">
            <div>
              <p className="font-medium">{label}</p>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            <span className="text-muted-foreground transition-transform group-open:rotate-90">
              ›
            </span>
          </summary>

          <form action={action} className="border-t border-border px-5 pb-5 pt-4 space-y-4">
            <input type="hidden" name="sourceType" value={type} />
            <input type="hidden" name="subjectId" value={subjectId} />

            {type === "pdf" && (
              <Field label="Choose file" htmlFor={`file-${type}`}>
                <input
                  id={`file-${type}`}
                  name="file"
                  type="file"
                  accept=".pdf"
                  required
                  className="block w-full rounded-lg border border-input bg-transparent px-4 py-3 text-sm text-foreground file:mr-4 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm file:text-foreground"
                />
              </Field>
            )}

            {type === "text" && (
              <Field label="Your notes" htmlFor={`content-${type}`}>
                <textarea
                  id={`content-${type}`}
                  name="rawContent"
                  rows={6}
                  placeholder="Paste your notes here (min. 50 characters)..."
                  required
                  className={`${inputClass} resize-none`}
                />
              </Field>
            )}

            {type === "url" && (
              <Field label="URL" htmlFor={`content-${type}`}>
                <input
                  id={`content-${type}`}
                  name="rawContent"
                  type="url"
                  placeholder="https://..."
                  required
                  className={inputClass}
                />
              </Field>
            )}

            <PrimaryButton>Continue →</PrimaryButton>
          </form>
        </details>
      ))}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function ErrorMessage({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {children}
    </p>
  );
}

function PrimaryButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className="w-full rounded-lg bg-primary px-6 py-3.5 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90"
    >
      {children}
    </button>
  );
}

function BackLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      className="block text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
    >
      ← Back
    </a>
  );
}

const inputClass =
  "block w-full rounded-lg border border-input bg-transparent px-4 py-3.5 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";
