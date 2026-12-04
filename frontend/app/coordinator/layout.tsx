"use client";

import RoleShell from "@/components/RoleShell";
import type { NavItem } from "@/components/Sidebar";

const NAV_ITEMS: NavItem[] = [
  { href: "/coordinator", label: "Overview", icon: "fa-home", exact: true },
  { href: "/coordinator/doctors", label: "Doctors schedule", icon: "fa-calendar" },
  { href: "/coordinator/rooms", label: "Rooms", icon: "fa-bed" },
  { href: "/coordinator/about", label: "About Us", icon: "fa-info-circle" },
];

export default function CoordinatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell role="coordinator" navItems={NAV_ITEMS}>
      {children}
    </RoleShell>
  );
}
