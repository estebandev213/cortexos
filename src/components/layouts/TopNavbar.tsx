"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Map, Brain, Upload, LogOut } from "lucide-react";
import { signOut } from "@/server/actions/auth";

type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  exact?: boolean;
};

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/roadmaps", label: "Roadmaps", icon: Map },
  { href: "/dashboard/review", label: "Review", icon: Brain },
  { href: "/dashboard/import", label: "Import", icon: Upload },
];

function NavLink({ href, label, icon: Icon, exact }: NavItem) {
  const pathname = usePathname();
  const isActive = exact ? pathname === href : pathname.startsWith(href);
  const [hovered, setHovered] = useState(false);

  return (
    <Link
      href={href}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        height: 32,
        padding: "0 10px",
        borderRadius: 6,
        background: isActive
          ? "rgba(16,185,129,0.08)"
          : hovered
            ? "rgba(255,255,255,0.04)"
            : "transparent",
        color: isActive ? "#10b981" : hovered ? "var(--text)" : "var(--text-muted)",
        textDecoration: "none",
        fontSize: 13,
        fontWeight: isActive ? 500 : 400,
        transition: "background 150ms ease, color 150ms ease",
        whiteSpace: "nowrap",
      }}
    >
      <Icon
        size={14}
        style={{
          color: isActive ? "#10b981" : "var(--text-faint)",
          flexShrink: 0,
          transition: "color 150ms ease",
        }}
      />
      {label}
    </Link>
  );
}

export function TopNavbar({ userName, userEmail }: { userName: string | null; userEmail: string }) {
  const displayName = userName ?? userEmail.split("@")[0];

  return (
    <header
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 52,
        zIndex: 40,
        background: "rgba(15,15,19,0.85)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          height: "100%",
          padding: "0 24px",
          display: "flex",
          alignItems: "center",
          position: "relative",
        }}
      >
        {/* Logo — left */}
        <Link
          href="/dashboard"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "#10b981",
              boxShadow: "0 0 8px rgba(16,185,129,0.8)",
              flexShrink: 0,
            }}
          />
          <span
            style={{
              color: "white",
              fontWeight: 600,
              fontSize: 14,
              letterSpacing: "-0.02em",
            }}
          >
            CortexOS
          </span>
        </Link>

        {/* Nav — absolutely centered */}
        <nav
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 2,
          }}
        >
          {navItems.map((item) => (
            <NavLink key={item.href} {...item} />
          ))}
        </nav>

        {/* User — right */}
        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontSize: 12,
              color: "var(--text-faint)",
              maxWidth: 160,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {displayName}
          </span>
          <button
            type="button"
            style={{
              background: "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)",
              color: "#fff",
              border: "none",
              borderRadius: 6,
              padding: "5px 12px",
              fontSize: 12,
              fontWeight: 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
              letterSpacing: "-0.01em",
            }}
          >
            Upgrade now
          </button>
          <form action={signOut}>
            <button
              type="submit"
              title="Sign out"
              style={{
                background: "rgba(255,255,255,0.04)",
                color: "var(--text-faint)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 6,
                padding: "5px 7px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                transition: "background 150ms ease, border-color 150ms ease, color 150ms ease",
              }}
            >
              <LogOut size={13} />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
