"use client";

import { useState, useEffect, useCallback, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Search,
  FileText,
  Link2,
  AlignLeft,
  Trash2,
  FileCheck,
  Clock,
  AlertCircle,
  BookOpen,
  NotebookText,
} from "lucide-react";
import { deleteImport, type ImportWithSubject } from "@/server/actions/library";

type Subject = { id: string; title: string };

type Props = {
  imports: ImportWithSubject[];
  subjects: Subject[];
  totalCount: number;
};

function getSourceColor(sourceType: string): { color: string; bg: string; border: string } {
  if (sourceType === "pdf")
    return { color: "#f87171", bg: "rgba(239,68,68,0.1)", border: "rgba(239,68,68,0.2)" };
  if (sourceType === "url")
    return { color: "#818cf8", bg: "rgba(99,102,241,0.1)", border: "rgba(99,102,241,0.2)" };
  return { color: "#34d399", bg: "rgba(52,211,153,0.1)", border: "rgba(52,211,153,0.2)" };
}

function getStatusMeta(status: string): { label: string; color: string; bg: string } {
  if (status === "completed")
    return { label: "Ready", color: "#818cf8", bg: "rgba(99,102,241,0.12)" };
  if (status === "processing")
    return { label: "Processing", color: "#fbbf24", bg: "rgba(245,158,11,0.12)" };
  if (status === "failed") return { label: "Failed", color: "#f87171", bg: "rgba(239,68,68,0.12)" };
  return { label: "Pending", color: "rgba(255,255,255,0.4)", bg: "rgba(255,255,255,0.05)" };
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

function truncateContent(content: string | null, max = 80): string {
  if (!content) return "";
  const stripped = content.replace(/\s+/g, " ").trim();
  return stripped.length > max ? stripped.slice(0, max) + "…" : stripped;
}

function ImportCard({
  item,
  onDelete,
}: {
  item: ImportWithSubject;
  onDelete: (id: string) => void;
}) {
  const router = useRouter();
  const srcColors = getSourceColor(item.sourceType);
  const statusMeta = getStatusMeta(item.status);
  const [hovered, setHovered] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const label =
    item.fileName ?? (item.rawContent ? truncateContent(item.rawContent, 40) : "Untitled");
  const preview = truncateContent(item.rawContent);

  return (
    <div
      className="ds-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setConfirmDelete(false);
      }}
      onClick={() => {
        if (item.roadmapId) router.push(`/dashboard/roadmap/${item.roadmapId}`);
      }}
      style={{
        padding: "14px 16px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        background: hovered ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.04)",
        border: `1px solid ${hovered ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.07)"}`,
        borderLeft: "3px solid #6366f1",
        borderRadius: 12,
        transition: "background 150ms ease, border-color 150ms ease",
        position: "relative",
        overflow: "hidden",
        cursor: item.roadmapId ? "pointer" : "default",
      }}
    >
      {/* Header row */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 10,
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: srcColors.bg,
              border: `1px solid ${srcColors.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {item.sourceType === "pdf" ? (
              <FileText size={16} style={{ color: srcColors.color }} />
            ) : item.sourceType === "url" ? (
              <Link2 size={16} style={{ color: srcColors.color }} />
            ) : (
              <AlignLeft size={16} style={{ color: srcColors.color }} />
            )}
          </div>
          <p
            style={{
              fontSize: 14,
              fontWeight: 500,
              color: "white",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              lineHeight: 1.3,
            }}
          >
            {label}
          </p>
        </div>

        {/* Delete button */}
        {hovered && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (confirmDelete) {
                onDelete(item.id);
              } else {
                setConfirmDelete(true);
              }
            }}
            title={confirmDelete ? "Click again to confirm" : "Delete import"}
            style={{
              background: confirmDelete ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.06)",
              border: `1px solid ${confirmDelete ? "rgba(239,68,68,0.35)" : "rgba(255,255,255,0.1)"}`,
              borderRadius: 6,
              padding: "4px 8px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
              flexShrink: 0,
              transition: "background 150ms ease",
            }}
          >
            <Trash2
              size={13}
              style={{ color: confirmDelete ? "#f87171" : "rgba(255,255,255,0.4)" }}
            />
            {confirmDelete && (
              <span style={{ fontSize: 11, color: "#f87171", fontWeight: 500 }}>Confirm</span>
            )}
          </button>
        )}
      </div>

      {/* Preview */}
      {preview && (
        <p
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.35)",
            lineHeight: 1.6,
            overflow: "hidden",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
          }}
        >
          {preview}
        </p>
      )}

      {/* Footer */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginTop: "auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {/* Status badge */}
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 11,
              fontWeight: 500,
              color: statusMeta.color,
              background: statusMeta.bg,
              borderRadius: 4,
              padding: "2px 7px",
            }}
          >
            {item.status === "completed" ? (
              <FileCheck size={10} />
            ) : item.status === "failed" ? (
              <AlertCircle size={10} />
            ) : (
              <Clock size={10} />
            )}
            {statusMeta.label}
          </span>

          {/* Subject */}
          {item.subjectTitle && (
            <span
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.3)",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 4,
                padding: "2px 7px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                maxWidth: 120,
              }}
            >
              {item.subjectTitle}
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <Link
            href={`/dashboard/import/${item.id}/notes`}
            onClick={(e) => e.stopPropagation()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              height: 26,
              padding: "0 9px",
              borderRadius: 6,
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(255,255,255,0.04)",
              color: "rgba(255,255,255,0.45)",
              fontSize: 11,
              fontWeight: 500,
              textDecoration: "none",
              transition: "background 150ms ease, border-color 150ms ease, color 150ms ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.08)";
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)";
              e.currentTarget.style.color = "rgba(255,255,255,0.8)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.04)";
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)";
              e.currentTarget.style.color = "rgba(255,255,255,0.45)";
            }}
          >
            <NotebookText size={11} />
            View Notes
          </Link>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)" }}>
            {formatDate(item.createdAt)}
          </span>
        </div>
      </div>
    </div>
  );
}

type FilterType = "all" | "pdf" | "text" | "url";

export function LibraryClient({ imports, subjects, totalCount }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQuery = searchParams.get("q") ?? "";
  const currentType = (searchParams.get("type") ?? "all") as FilterType;
  const currentSubject = searchParams.get("subject") ?? "";

  const [inputValue, setInputValue] = useState(currentQuery);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const items = imports.filter((i) => !deletedIds.has(i.id));

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        if (val === null || val === "" || val === "all") {
          params.delete(key);
        } else {
          params.set(key, val);
        }
      }
      const qs = params.toString();
      startTransition(() => {
        router.push(`${pathname}${qs ? `?${qs}` : ""}`);
      });
    },
    [router, pathname, searchParams],
  );

  // Debounce search input → URL
  useEffect(() => {
    const id = setTimeout(() => {
      if (inputValue !== currentQuery) {
        updateParams({ q: inputValue });
      }
    }, 300);
    return () => clearTimeout(id);
  }, [inputValue, currentQuery, updateParams]);

  const handleDelete = async (importId: string) => {
    setIsDeleting(importId);
    setDeletedIds((prev) => new Set(prev).add(importId));
    const result = await deleteImport(importId);
    if (!result.success) {
      setDeletedIds((prev) => {
        const next = new Set(prev);
        next.delete(importId);
        return next;
      });
    }
    setIsDeleting(null);
    router.refresh();
  };

  const filterTypes: { label: string; value: FilterType }[] = [
    { label: "All", value: "all" },
    { label: "PDF", value: "pdf" },
    { label: "Text", value: "text" },
    { label: "URL", value: "url" },
  ];

  return (
    <div>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 28,
              fontWeight: 700,
              color: "white",
              letterSpacing: "-0.03em",
              lineHeight: 1.1,
            }}
          >
            My Library
          </h1>
          <p style={{ fontSize: 14, color: "rgba(255,255,255,0.35)", marginTop: 4 }}>
            {totalCount} {totalCount === 1 ? "import" : "imports"}
          </p>
        </div>
      </div>

      {/* Search + Filters */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 28 }}>
        {/* Search bar */}
        <div style={{ position: "relative", maxWidth: 480 }}>
          <Search
            size={16}
            style={{
              position: "absolute",
              left: 14,
              top: "50%",
              transform: "translateY(-50%)",
              color: "rgba(255,255,255,0.3)",
              pointerEvents: "none",
            }}
          />
          <input
            type="text"
            placeholder="Search your library…"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            style={{
              width: "100%",
              height: 40,
              paddingLeft: 42,
              paddingRight: 16,
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 8,
              color: "white",
              fontSize: 14,
              outline: "none",
              transition: "border-color 150ms ease",
              boxSizing: "border-box",
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = "rgba(99,102,241,0.5)";
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)";
            }}
          />
          {isPending && (
            <div
              style={{
                position: "absolute",
                right: 12,
                top: "50%",
                transform: "translateY(-50%)",
                width: 14,
                height: 14,
                borderRadius: "50%",
                border: "2px solid rgba(99,102,241,0.3)",
                borderTopColor: "#6366f1",
                animation: "spin 0.6s linear infinite",
              }}
            />
          )}
        </div>

        {/* Filter pills */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {filterTypes.map(({ label, value }) => {
            const active = currentType === value;
            return (
              <button
                key={value}
                onClick={() => updateParams({ type: value })}
                style={{
                  height: 30,
                  padding: "0 12px",
                  borderRadius: 20,
                  border: `1px solid ${active ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.1)"}`,
                  background: active ? "#6366f1" : "transparent",
                  color: active ? "white" : "rgba(255,255,255,0.45)",
                  fontSize: 12,
                  fontWeight: active ? 600 : 400,
                  cursor: "pointer",
                  transition: "all 150ms ease",
                }}
              >
                {label}
              </button>
            );
          })}

          {subjects.length > 0 && (
            <>
              <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)" }} />
              <BookOpen size={13} style={{ color: "rgba(255,255,255,0.25)" }} />
              {subjects.map((s) => {
                const active = currentSubject === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => updateParams({ subject: active ? null : s.id })}
                    style={{
                      height: 30,
                      padding: "0 12px",
                      borderRadius: 20,
                      border: `1px solid ${active ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.1)"}`,
                      background: active ? "#6366f1" : "transparent",
                      color: active ? "white" : "rgba(255,255,255,0.45)",
                      fontSize: 12,
                      fontWeight: active ? 600 : 400,
                      cursor: "pointer",
                      transition: "all 150ms ease",
                      maxWidth: 160,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {s.title}
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* Grid */}
      {items.length === 0 ? (
        <div
          className="ds-card"
          style={{
            padding: "64px 24px",
            textAlign: "center",
            border: "1px dashed rgba(255,255,255,0.1)",
          }}
        >
          <p style={{ fontSize: 15, color: "rgba(255,255,255,0.45)", fontWeight: 500 }}>
            {currentQuery || currentType !== "all" || currentSubject
              ? "No results found"
              : "Your library is empty"}
          </p>
          <p style={{ fontSize: 13, color: "rgba(255,255,255,0.25)", marginTop: 6 }}>
            {currentQuery || currentType !== "all" || currentSubject
              ? "Try adjusting your search or filters."
              : "Import content to build your knowledge base."}
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 14,
            opacity: isPending || isDeleting ? 0.7 : 1,
            transition: "opacity 200ms ease",
          }}
        >
          {items.map((item) => (
            <ImportCard key={item.id} item={item} onDelete={handleDelete} />
          ))}
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: translateY(-50%) rotate(360deg); } }
      `}</style>
    </div>
  );
}
