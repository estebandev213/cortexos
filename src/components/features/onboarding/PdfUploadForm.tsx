"use client";

import { useRef, useState, useTransition } from "react";
import { ChevronRight } from "lucide-react";
import { uploadAndCreateImport } from "@/server/actions/import";

export function PdfUploadForm({ subjectId }: { subjectId: string }) {
  const [isPending, startTransition] = useTransition();
  const [uploaded, setUploaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.set("sourceType", "pdf");
    formData.set("subjectId", subjectId);
    formData.set("file", file);

    startTransition(async () => {
      setError(null);
      const result = await uploadAndCreateImport(formData);
      if (result.success) {
        setUploaded(true);
      } else {
        setError(result.error ?? "Upload failed");
      }
    });
  }

  if (uploaded) {
    return (
      <div className="rounded-lg border border-border px-5 py-4 text-sm text-foreground bg-muted/30">
        File uploaded successfully. Processing will happen in the background.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="file-pdf" className="block text-sm font-medium text-foreground">
          Choose file
        </label>
        <input
          ref={fileRef}
          id="file-pdf"
          name="file"
          type="file"
          accept=".pdf"
          required
          disabled={isPending}
          className="block w-full rounded-lg border border-input bg-transparent px-4 py-3 text-sm text-foreground file:mr-4 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm file:text-foreground disabled:opacity-50"
        />
      </div>

      {error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="cursor-pointer w-full rounded-lg bg-primary px-6 py-3.5 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? (
          "Uploading…"
        ) : (
          <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
            Upload PDF <ChevronRight size={16} />
          </span>
        )}
      </button>
    </form>
  );
}
