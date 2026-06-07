"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Home,
  BookOpen,
  GraduationCap,
  Zap,
  Trophy,
  Calendar,
  MessageSquare,
  Library,
  ChevronDown,
  ChevronRight,
  Crown,
  PanelLeftClose,
} from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  exact?: boolean;
};

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: Home, exact: true },
  { href: "/dashboard/roadmaps", label: "My Roadmaps", icon: BookOpen },
  { href: "/dashboard/courses", label: "Courses", icon: GraduationCap },
  { href: "/dashboard/review", label: "Sessions", icon: Zap },
  { href: "/dashboard/achievements", label: "Achievements", icon: Trophy },
  { href: "/dashboard/calendar", label: "Calendar", icon: Calendar },
  { href: "/dashboard/chat", label: "Chat", icon: MessageSquare },
  { href: "/library", label: "My Library", icon: Library },
];

function NavLink({
  href,
  label,
  icon: Icon,
  exact,
  isCollapsed,
}: NavItem & { isCollapsed: boolean }) {
  const pathname = usePathname();
  const isActive = exact ? pathname === href : pathname.startsWith(href);
  const [hovered, setHovered] = useState(false);

  return (
    <Link
      href={href}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={isCollapsed ? label : undefined}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: isCollapsed ? "center" : "flex-start",
        gap: isCollapsed ? 0 : 10,
        height: 48,
        padding: isCollapsed ? "0" : "0 12px",
        borderRadius: 8,
        background: isActive
          ? "rgba(16,185,129,0.12)"
          : hovered
            ? "rgba(255,255,255,0.04)"
            : "transparent",
        color: isActive ? "#ffffff" : hovered ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.45)",
        textDecoration: "none",
        fontSize: 14,
        fontWeight: isActive ? 500 : 400,
        transition: "background 150ms ease, color 150ms ease, padding 300ms ease",
        whiteSpace: "nowrap",
        overflow: "hidden",
      }}
    >
      <Icon
        size={18}
        style={{
          color: isActive
            ? "#10b981"
            : hovered
              ? "rgba(255,255,255,0.5)"
              : "rgba(255,255,255,0.35)",
          flexShrink: 0,
          transition: "color 150ms ease",
        }}
      />
      {!isCollapsed && <span style={{ transition: "opacity 300ms ease" }}>{label}</span>}
    </Link>
  );
}

export function Sidebar({
  userName,
  userEmail,
  subscriptionTier = "free",
}: {
  userName: string | null;
  userEmail: string;
  subscriptionTier?: string;
}) {
  const displayName = userName ?? userEmail.split("@")[0] ?? "User";
  const initial = displayName.charAt(0).toUpperCase();
  const isPro = subscriptionTier === "pro";
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside
      style={{
        width: isCollapsed ? 80 : 240,
        transition: "width 300ms cubic-bezier(0.4, 0, 0.2, 1)",
        flexShrink: 0,
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "rgba(5,12,9,0.55)",
        backdropFilter: "blur(20px) saturate(180%)",
        WebkitBackdropFilter: "blur(20px) saturate(180%)",
        borderRight: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      {/* Logo */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: isCollapsed ? "center" : "space-between",
          minHeight: 76,
          paddingTop: 16,
          paddingBottom: 8,
          paddingLeft: isCollapsed ? 0 : 16,
          paddingRight: isCollapsed ? 0 : 16,
          flexShrink: 0,
          borderBottom: "1px solid rgba(255,255,255,0.03)",
        }}
      >
        {isCollapsed ? (
          <button
            onClick={() => setIsCollapsed(false)}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
            }}
            title="Expand Sidebar"
          >
            <div style={{ flexShrink: 0, width: 52, height: 52, position: "relative" }}>
              <Image src="/logo.png" alt="CortexOS Logo" fill style={{ objectFit: "contain" }} />
            </div>
          </button>
        ) : (
          <>
            <Link
              href="/dashboard"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 2,
                overflow: "hidden",
                textDecoration: "none",
              }}
            >
              <div style={{ flexShrink: 0, width: 52, height: 52, position: "relative" }}>
                <Image src="/logo.png" alt="CortexOS Logo" fill style={{ objectFit: "contain" }} />
              </div>
              <span
                style={{
                  color: "white",
                  fontSize: 20,
                  fontWeight: 600,
                  letterSpacing: "-0.02em",
                  whiteSpace: "nowrap",
                }}
              >
                CortexOS
              </span>
            </Link>

            <button
              onClick={() => setIsCollapsed(true)}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "rgba(255,255,255,0.5)",
                padding: 4,
                borderRadius: 6,
                transition: "background 150ms ease, color 150ms ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(255,255,255,0.1)";
                e.currentTarget.style.color = "rgba(255,255,255,0.9)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = "rgba(255,255,255,0.5)";
              }}
              title="Collapse Sidebar"
            >
              <PanelLeftClose size={18} />
            </button>
          </>
        )}
      </div>

      {/* Nav */}
      <nav
        style={{
          flex: 1,
          padding: "16px 8px",
          display: "flex",
          flexDirection: "column",
          gap: 4,
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        {navItems.map((item) => (
          <NavLink key={`${item.href}-${item.label}`} {...item} isCollapsed={isCollapsed} />
        ))}
      </nav>

      {/* Bottom */}
      <div
        style={{
          padding: isCollapsed ? "16px 8px" : 16,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {/* User card */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: isCollapsed ? "center" : "flex-start",
            gap: 12,
            padding: isCollapsed ? "10px 0" : "10px 12px",
            borderRadius: 10,
            background: isCollapsed ? "transparent" : "rgba(255,255,255,0.03)",
            border: isCollapsed ? "none" : "1px solid rgba(255,255,255,0.06)",
          }}
          title={isCollapsed ? displayName : undefined}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #d97706, #92400e)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <span style={{ color: "white", fontSize: 14, fontWeight: 600 }}>{initial}</span>
          </div>
          {!isCollapsed && (
            <>
              <div style={{ flex: 1, minWidth: 0 }}>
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
                  {displayName}
                </p>
                {isPro ? (
                  <span
                    style={{
                      display: "inline-block",
                      marginTop: 3,
                      fontSize: 10,
                      fontWeight: 600,
                      letterSpacing: "0.06em",
                      color: "#10b981",
                      background: "rgba(16,185,129,0.12)",
                      border: "1px solid rgba(16,185,129,0.35)",
                      borderRadius: 4,
                      padding: "1px 6px",
                      boxShadow: "0 0 8px rgba(16,185,129,0.25)",
                    }}
                  >
                    PRO
                  </span>
                ) : (
                  <span
                    style={{
                      display: "inline-block",
                      marginTop: 3,
                      fontSize: 10,
                      fontWeight: 500,
                      letterSpacing: "0.04em",
                      color: "rgba(255,255,255,0.35)",
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 4,
                      padding: "1px 6px",
                    }}
                  >
                    FREE PLAN
                  </span>
                )}
              </div>
              <ChevronDown size={15} style={{ color: "rgba(255,255,255,0.3)", flexShrink: 0 }} />
            </>
          )}
        </div>

        {/* Upgrade card — free users only */}
        {!isPro && !isCollapsed && (
          <div
            style={{
              background: "rgba(15,15,20,0.8)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 12,
              padding: "12px 14px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
              <Crown size={15} style={{ color: "#f59e0b" }} />
              <span style={{ fontSize: 13, fontWeight: 600, color: "white" }}>Upgrade to Pro</span>
            </div>
            <p
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.4)",
                lineHeight: 1.6,
                marginBottom: 10,
              }}
            >
              Unlock advanced roadmaps, AI tutor and exclusive content.
            </p>
            <Link href="/pricing" style={{ display: "block", textDecoration: "none" }}>
              <div
                style={{
                  background: "linear-gradient(135deg, #10b981, #059669)",
                  color: "white",
                  borderRadius: 8,
                  height: 34,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: "pointer",
                  letterSpacing: "0.01em",
                }}
              >
                Upgrade Now <ChevronRight size={16} />
              </div>
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
