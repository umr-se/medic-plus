"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import ChatWidget from "@/components/ChatWidget";
import Sidebar, { type NavItem } from "@/components/Sidebar";
import { useAuth } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/roles";
import type { Role } from "@/lib/types";

type RoleShellProps = {
  role: Role;
  navItems: NavItem[];
  children: React.ReactNode;
};

export default function RoleShell({ role, navItems, children }: RoleShellProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== role) {
      router.replace(ROLE_HOME[user.role]);
    }
  }, [user, loading, role, router]);

  if (loading || !user || user.role !== role) {
    return (
      <div className="screen-loader">
        <div className="spinner-border spinner-brand" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar role={role} navItems={navItems} />
      <main className="app-main">{children}</main>
      <ChatWidget />
    </div>
  );
}
