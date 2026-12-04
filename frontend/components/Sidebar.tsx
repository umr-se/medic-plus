"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/roles";
import type { Role } from "@/lib/types";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  exact?: boolean;
};

type SidebarProps = {
  role: Role;
  navItems: NavItem[];
};

export default function Sidebar({ role, navItems }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <>
      <button
        type="button"
        className="sidebar-toggle"
        aria-label="Toggle navigation"
        onClick={() => setOpen((value) => !value)}
      >
        <i className={`fa ${open ? "fa-times" : "fa-bars"}`} aria-hidden="true" />
      </button>

      {open && <div className="sidebar-overlay" onClick={() => setOpen(false)} aria-hidden="true" />}

      <aside className={`sidebar${open ? " open" : ""}`}>
        <img src="/images/dcc.jpg" alt="Medic+" className="sidebar-logo" />

        <div className={`role-badge role-${role}`}>
          <i className={`fa ${role === "admin" ? "fa-shield" : role === "doctor" ? "fa-user-md" : role === "coordinator" ? "fa-clipboard" : "fa-user"}`} aria-hidden="true" />
          {ROLE_LABEL[role]}
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link${isActive(item) ? " active" : ""}`}
            >
              <i className={`fa ${item.icon}`} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div className="admin-meta">
              {user.first_name} {user.last_name}
              <span>@{user.username}</span>
            </div>
          )}
          <button type="button" className="sidebar-link logout-button" onClick={handleLogout}>
            <i className="fa fa-sign-out" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
