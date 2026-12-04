export type Role = "admin" | "doctor" | "patient" | "coordinator";

export type User = {
  id: string;
  role: Role;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
};

export type Doctor = {
  id: string;
  name: string;
  designation: string;
  image_url: string | null;
  specialization: string;
  on_time: string;
  off_time: string;
  room: number | null;
};

export type Patient = {
  id: string;
  patient_name: string;
  category: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  room: number | null;
  image_url: string | null;
};

export type RoomPatientCandidate = Pick<Patient, "id" | "patient_name">;

export type RoomCandidates = {
  patients: RoomPatientCandidate[];
};

export type RoomAssignment = {
  room: number;
  doctor: Doctor | null;
  patient: Patient | null;
};

export type RoomMe = {
  room: number | null;
  doctor: Doctor | null;
  patient: Patient | null;
};

export type ChatMessage = {
  id: string;
  sender: "user" | "assistant";
  content: string;
  created_at: string;
};

export type ChatConversation = {
  user_id: string;
  role: "doctor" | "patient" | "coordinator";
  user_name: string;
  latest_message: string;
  latest_at: string;
};

export type Service = {
  id: string;
  name: string;
  type: string;
  detail: string;
};

export type SignupRole = "doctor" | "patient" | "coordinator";

export type SignupProfile = {
  name?: string;
  designation?: string;
  specialization?: string;
  on_time?: string;
  off_time?: string;
  patient_name?: string;
  category?: string;
  age?: number;
  gender?: "Male" | "Female" | "Other";
  room?: number;
};

export type Signup = {
  id: string;
  role: SignupRole;
  status: "pending";
  email: string;
  username: string;
  profile: SignupProfile;
  created_at: string;
};
