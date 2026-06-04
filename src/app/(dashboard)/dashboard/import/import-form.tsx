"use client";

import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  UploadCloud,
  FileText,
  Link as LinkIcon,
  CheckCircle,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { uploadAndCreateImport } from "@/server/actions/import";
import { processImport } from "@/server/actions/import";
import { generateRoadmap } from "@/server/actions/roadmap";

type Tab = "pdf" | "text" | "url";
type Subject = { id: string; title: string };

const STEPS = ["Uploading…", "Processing…", "Generating roadmap…"] as const;

const tabs = [
  { key: "pdf" as const, label: "PDF", icon: UploadCloud },
  { key: "text" as const, label: "Text", icon: FileText },
  { key: "url" as const, label: "URL", icon: LinkIcon },
];

const inputStyle = {
  width: "100%",
  height: 40,
  borderRadius: "var(--radius)",
  border: "1px solid rgba(255,255,255,0.08)",
  background: "rgba(255,255,255,0.03)",
  color: "white",
  padding: "0 12px",
  fontSize: 14,
  outline: "none",
  transition: "border-color 200ms ease",
} as const;

export function ImportForm({ subjects }: { subjects: Subject[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [tab, setTab] = useState<Tab>("pdf");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "__new__");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [textContent, setTextContent] = useState("");
  const [urlValue, setUrlValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isNew = subjectId === "__new__";
  const currentStep = stepIndex !== null ? STEPS[stepIndex] : null;

  function validate(): string | null {
    if (isNew && !newSubjectName.trim()) return "Please enter a subject name.";
    if (!isNew && !subjectId) return "Please select a subject.";
    if (tab === "pdf" && !file) return "Please select a PDF file.";
    if (tab === "text" && textContent.trim().length < 50)
      return "Text must be at least 50 characters.";
    if (tab === "url" && !urlValue.trim()) return "Please enter a URL.";
    return null;
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped?.type === "application/pdf") setFile(dropped);
    else setError("Only PDF files are supported.");
  }

  function handleSubmit() {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);

    startTransition(async () => {
      const formData = new FormData();
      formData.set("sourceType", tab);

      if (isNew) {
        formData.set("newSubjectName", newSubjectName.trim());
      } else {
        formData.set("subjectId", subjectId);
      }

      if (tab === "pdf") {
        formData.set("file", file!);
      } else {
        formData.set("rawContent", tab === "text" ? textContent : urlValue);
      }

      setStepIndex(0);
      const uploadResult = await uploadAndCreateImport(formData);
      if (!uploadResult.success || !uploadResult.importId) {
        if (uploadResult.limitReached) {
          setLimitReached(true);
          setStepIndex(null);
          return;
        }
        setError(uploadResult.error ?? "Upload failed.");
        setStepIndex(null);
        return;
      }

      setStepIndex(1);
      const processResult = await processImport(uploadResult.importId);
      if (!processResult.success) {
        setError(processResult.error ?? "Processing failed.");
        setStepIndex(null);
        return;
      }

      setStepIndex(2);
      const generateResult = await generateRoadmap(uploadResult.importId);
      if (!generateResult.success || !generateResult.roadmapId) {
        setError(generateResult.error ?? "Roadmap generation failed.");
        setStepIndex(null);
        return;
      }

      router.push(`/dashboard/roadmap/${generateResult.roadmapId}`);
    });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <section>
        <label
          style={{
            display: "block",
            fontSize: 11,
            color: "rgba(255,255,255,0.25)",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            marginBottom: 8,
          }}
        >
          Subject
        </label>
        <select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          disabled={isPending}
          style={{ ...inputStyle, cursor: isPending ? "not-allowed" : "pointer" }}
          onFocus={(e) => (e.target.style.borderColor = "rgba(16,185,129,0.5)")}
          onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id} style={{ background: "#1a1a22" }}>
              {s.title}
            </option>
          ))}
          <option value="__new__" style={{ background: "#1a1a22" }}>
            + New subject
          </option>
        </select>

        {isNew && (
          <div style={{ marginTop: 8 }}>
            <input
              type="text"
              placeholder="Subject name"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              disabled={isPending}
              autoFocus
              style={{ ...inputStyle }}
              onFocus={(e) => (e.target.style.borderColor = "rgba(16,185,129,0.5)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
            />
          </div>
        )}
      </section>

      <section>
        <label
          style={{
            display: "block",
            fontSize: 11,
            color: "rgba(255,255,255,0.25)",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            marginBottom: 8,
          }}
        >
          Source
        </label>
        <div
          style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "var(--radius)",
            padding: 4,
            display: "flex",
            gap: 2,
          }}
        >
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setError(null);
              }}
              disabled={isPending}
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 6,
                background: tab === key ? "rgba(255,255,255,0.06)" : "transparent",
                color: tab === key ? "white" : "var(--text-faint)",
                border: tab === key ? "1px solid rgba(255,255,255,0.10)" : "1px solid transparent",
                fontSize: 13,
                fontWeight: tab === key ? 500 : 400,
                cursor: isPending ? "not-allowed" : "pointer",
                opacity: isPending ? 0.5 : 1,
                transition: "background 150ms ease, color 150ms ease",
              }}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        <div style={{ marginTop: 16 }}>
          {tab === "pdf" && (
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                border: `1px dashed ${isDragging ? "rgba(16,185,129,0.6)" : "rgba(16,185,129,0.3)"}`,
                borderRadius: "var(--radius)",
                padding: "40px 24px",
                background: isDragging ? "rgba(16,185,129,0.08)" : "rgba(16,185,129,0.04)",
                cursor: "pointer",
                transition: "border-color 200ms ease, background 200ms ease",
                textAlign: "center",
                boxShadow: isDragging ? "inset 0 0 30px rgba(16,185,129,0.05)" : "none",
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              {file ? (
                <>
                  <CheckCircle size={32} style={{ color: "#4ade80" }} />
                  <p style={{ fontSize: 14, fontWeight: 500, color: "white" }}>{file.name}</p>
                  <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {(file.size / 1024 / 1024).toFixed(2)} MB · Click to replace
                  </p>
                </>
              ) : (
                <>
                  <UploadCloud size={32} style={{ color: "rgba(16,185,129,0.6)" }} />
                  <p style={{ fontSize: 14, color: "var(--text-muted)" }}>
                    Drag and drop a PDF, or click to browse
                  </p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                disabled={isPending}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setFile(f);
                    setError(null);
                  }
                }}
              />
            </label>
          )}

          {tab === "text" && (
            <div>
              <textarea
                style={{
                  width: "100%",
                  borderRadius: "var(--radius)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  background: "rgba(255,255,255,0.03)",
                  padding: 12,
                  fontSize: 14,
                  color: "white",
                  minHeight: 160,
                  outline: "none",
                  resize: "vertical",
                  transition: "border-color 200ms ease",
                  boxSizing: "border-box",
                }}
                placeholder="Paste your study material here (minimum 50 characters)…"
                value={textContent}
                onChange={(e) => {
                  setTextContent(e.target.value);
                  setError(null);
                }}
                disabled={isPending}
                onFocus={(e) => (e.target.style.borderColor = "rgba(16,185,129,0.5)")}
                onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
              />
              <p
                style={{
                  marginTop: 4,
                  textAlign: "right",
                  fontSize: 12,
                  color: "var(--text-faint)",
                }}
              >
                {textContent.length} chars
                {textContent.length < 50 ? ` (${50 - textContent.length} more needed)` : ""}
              </p>
            </div>
          )}

          {tab === "url" && (
            <input
              type="url"
              placeholder="https://example.com/article"
              value={urlValue}
              onChange={(e) => {
                setUrlValue(e.target.value);
                setError(null);
              }}
              disabled={isPending}
              style={{ ...inputStyle }}
              onFocus={(e) => (e.target.style.borderColor = "rgba(16,185,129,0.5)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
            />
          )}
        </div>
      </section>

      {limitReached && (
        <div
          style={{
            border: "1px solid rgba(16,185,129,0.25)",
            background: "rgba(16,185,129,0.06)",
            borderRadius: "var(--radius)",
            padding: "16px 18px",
          }}
        >
          <p style={{ fontSize: 14, fontWeight: 600, color: "white", marginBottom: 4 }}>
            You&apos;ve reached your free plan limit
          </p>
          <p
            style={{
              fontSize: 13,
              color: "rgba(255,255,255,0.5)",
              marginBottom: 14,
              lineHeight: 1.5,
            }}
          >
            Upgrade to Pro for unlimited imports
          </p>
          <a
            href="/pricing"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              height: 36,
              padding: "0 16px",
              borderRadius: 8,
              background: "linear-gradient(135deg, #10b981, #059669)",
              color: "white",
              fontSize: 13,
              fontWeight: 500,
              textDecoration: "none",
              boxShadow: "0 0 16px rgba(16,185,129,0.3)",
            }}
          >
            Upgrade Now <ArrowRight size={14} />
          </a>
        </div>
      )}

      {error && (
        <div
          style={{
            border: "1px solid rgba(239,68,68,0.3)",
            background: "rgba(239,68,68,0.08)",
            borderRadius: "var(--radius)",
            padding: "10px 14px",
            fontSize: 13,
            color: "#f87171",
          }}
        >
          {error}
        </div>
      )}

      {currentStep && (
        <div
          className="ds-card"
          style={{
            padding: "14px 16px",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <Loader2 size={16} className="animate-spin" style={{ color: "#10b981", flexShrink: 0 }} />
          <div>
            <p style={{ fontSize: 13, fontWeight: 500, color: "white" }}>{currentStep}</p>
            <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
              {STEPS.map((s, i) => (
                <div
                  key={s}
                  style={{
                    height: 3,
                    width: 24,
                    borderRadius: 9999,
                    background:
                      stepIndex === null
                        ? "rgba(255,255,255,0.06)"
                        : i < stepIndex
                          ? "#4ade80"
                          : i === stepIndex
                            ? "linear-gradient(90deg, #10b981, #10b981)"
                            : "rgba(255,255,255,0.06)",
                    transition: "background 200ms ease",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={isPending}
        style={{
          width: "100%",
          height: 44,
          background: "#10b981",
          color: "white",
          border: "1px solid rgba(16,185,129,0.5)",
          borderRadius: "var(--radius)",
          fontSize: 15,
          fontWeight: 500,
          letterSpacing: "-0.01em",
          cursor: isPending ? "not-allowed" : "pointer",
          opacity: isPending ? 0.6 : 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          boxShadow: "0 0 20px rgba(16,185,129,0.3)",
          transition: "box-shadow 150ms ease",
        }}
      >
        {isPending ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            {currentStep ?? "Working…"}
          </>
        ) : (
          "Import & Generate Roadmap"
        )}
      </button>
    </div>
  );
}
