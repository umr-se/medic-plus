"use client";

import RoleShell from "@/components/RoleShell";
import type { NavItem } from "@/components/Sidebar";

const NAV_ITEMS: NavItem[] = [
  { href: "/doctor", label: "My profile", icon: "fa-home", exact: true },
  { href: "/doctor/timetable", label: "Doctors time table", icon: "fa-calendar" },
  { href: "/doctor/rooms", label: "Rooms", icon: "fa-bed" },
  { href: "/doctor/about", label: "About Us", icon: "fa-info-circle" },
];

export default function DoctorLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell role="doctor" navItems={NAV_ITEMS}>
      {children}
    </RoleShell>
  );
}
