import type { Role } from "./types";

export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  doctor: "/doctor",
  patient: "/patient",
  coordinator: "/coordinator",
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrator",
  doctor: "Doctor",
  patient: "Patient",
  coordinator: "Coordinator",
};

export const ROLE_ICON: Record<Role, string> = {
  admin: "fa-shield",
  doctor: "fa-user-md",
  patient: "fa-user",
  coordinator: "fa-clipboard",
};
