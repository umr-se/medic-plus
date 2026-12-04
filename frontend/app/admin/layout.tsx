"use client";

import RoleShell from "@/components/RoleShell";
import type { NavItem } from "@/components/Sidebar";

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "fa-home", exact: true },
  { href: "/admin/signups", label: "Approve accounts", icon: "fa-check-circle" },
  { href: "/admin/patients", label: "Patient's record", icon: "fa-address-book-o" },
  { href: "/admin/doctors", label: "Doctors time table", icon: "fa-calendar" },
  { href: "/admin/patients/new", label: "Add Patient's record", icon: "fa-user-plus" },
  { href: "/admin/doctors/new", label: "Add Doctor\'s record", icon: "fa-user-md" },
  { href: "/admin/rooms", label: "Rooms", icon: "fa-bed" },
  { href: "/admin/chat", label: "Chat history", icon: "fa-comments" },
  { href: "/admin/about", label: "About Us", icon: "fa-info-circle" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell role="admin" navItems={NAV_ITEMS}>
      {children}
    </RoleShell>
  );
}
