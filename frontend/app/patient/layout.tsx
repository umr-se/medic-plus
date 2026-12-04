"use client";

import RoleShell from "@/components/RoleShell";
import type { NavItem } from "@/components/Sidebar";

const NAV_ITEMS: NavItem[] = [
  { href: "/patient", label: "My record", icon: "fa-home", exact: true },
  { href: "/patient/doctors", label: "Doctors time table", icon: "fa-calendar" },
  { href: "/patient/rooms", label: "Rooms", icon: "fa-bed" },
  { href: "/patient/about", label: "About Us", icon: "fa-info-circle" },
];

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell role="patient" navItems={NAV_ITEMS}>
      {children}
    </RoleShell>
  );
}
