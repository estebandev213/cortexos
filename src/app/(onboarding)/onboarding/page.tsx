import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { subjectsTable, usersTable } from "@/lib/db/schema";
import { StepIndicator } from "@/components/features/onboarding/StepIndicator";
import { PdfUploadForm } from "@/components/features/onboarding/PdfUploadForm";
import { saveStep2, saveStep3, skipOnboarding } from "@/server/actions/onboarding";
import { Step1Form } from "./Step1Form";
import { HoursSlider } from "./HoursSlider";
import { FileText, AlignLeft, Link } from "lucide-react";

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

  const [dbUser, latestSubject] = await Promise.all([
    db
      .select({
        name: usersTable.name,
        primaryGoal: usersTable.primaryGoal,
        weeklyHoursAvailable: usersTable.weeklyHoursAvailable,
      })
      .from(usersTable)
      .where(eq(usersTable.id, user.id))
      .then((r) => r[0]),
    validStep === 2
      ? db
          .select({ title: subjectsTable.title })
          .from(subjectsTable)
          .where(eq(subjectsTable.userId, user.id))
          .orderBy(desc(subjectsTable.createdAt))
          .limit(1)
          .then((r) => r[0])
      : Promise.resolve(undefined),
  ]);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-lg space-y-10">
        <StepIndicator currentStep={validStep} />

        {validStep === 1 && (
          <Step1Form
            defaultName={dbUser?.name ?? ""}
            defaultPrimaryGoal={dbUser?.primaryGoal ?? ""}
          />
        )}
        {validStep === 2 && (
          <Step2Form
            error={error}
            action={saveStep2}
            defaultSubjectTitle={latestSubject?.title ?? ""}
            defaultHours={dbUser?.weeklyHoursAvailable ?? 4}
          />
        )}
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

function Step2Form({
  error,
  action,
  defaultSubjectTitle,
  defaultHours,
}: {
  error?: string;
  action: (formData: FormData) => Promise<void>;
  defaultSubjectTitle: string;
  defaultHours: number;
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
        <Field label="Your first subject" htmlFor="subjectTitle">
          <input
            id="subjectTitle"
            name="subjectTitle"
            type="text"
            placeholder="e.g. Python, Calculus"
            defaultValue={defaultSubjectTitle}
            required
            className={inputClass}
          />
        </Field>

        <HoursSlider defaultValue={defaultHours} />

        {error && <ErrorMessage>{error}</ErrorMessage>}

        <div className="flex flex-col gap-6 mt-6">
          <PrimaryButton>Continue</PrimaryButton>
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
    { type: "pdf", label: "Upload PDF", description: "Upload a PDF document", icon: FileText },
    { type: "text", label: "Paste text", description: "Paste notes or excerpts", icon: AlignLeft },
    { type: "url", label: "Paste URL", description: "Link to an article or page", icon: Link },
  ] as const;

  return (
    <div className="space-y-4">
      {options.map(({ type, label, description, icon: Icon }) => (
        <details key={type} name="source-type" className="group rounded-lg border border-border">
          <summary className="flex cursor-pointer select-none items-center justify-between px-5 py-4 text-foreground">
            <div className="flex items-center gap-4">
              <Icon size={20} className="shrink-0 text-muted-foreground" />
              <div>
                <p className="font-medium">{label}</p>
                <p className="text-sm text-muted-foreground">{description}</p>
              </div>
            </div>
            <span className="text-muted-foreground transition-transform group-open:rotate-90">
              ›
            </span>
          </summary>

          <div className="border-t border-border px-5 pb-5 pt-4 space-y-4">
            {type === "pdf" && <PdfUploadForm subjectId={subjectId} />}

            {type === "text" && (
              <form action={action} className="space-y-4">
                <input type="hidden" name="sourceType" value="text" />
                <input type="hidden" name="subjectId" value={subjectId} />
                <Field label="Your notes" htmlFor="content-text">
                  <textarea
                    id="content-text"
                    name="rawContent"
                    rows={6}
                    placeholder="Paste your notes here (min. 50 characters)..."
                    required
                    className={`${inputClass} resize-none`}
                  />
                </Field>
                <PrimaryButton>Continue</PrimaryButton>
              </form>
            )}

            {type === "url" && (
              <form action={action} className="space-y-4">
                <input type="hidden" name="sourceType" value="url" />
                <input type="hidden" name="subjectId" value={subjectId} />
                <Field label="URL" htmlFor="content-url">
                  <input
                    id="content-url"
                    name="rawContent"
                    type="url"
                    placeholder="https://..."
                    required
                    className={inputClass}
                  />
                </Field>
                <PrimaryButton>Continue</PrimaryButton>
              </form>
            )}
          </div>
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
      className="mt-8 cursor-pointer w-full rounded-lg bg-primary px-6 py-3.5 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90"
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
