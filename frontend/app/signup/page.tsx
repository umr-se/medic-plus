"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import AuthCard from "@/components/AuthCard";
import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE_HOME, ROLE_ICON, ROLE_LABEL } from "@/lib/roles";
import type { Signup, SignupRole } from "@/lib/types";

const SIGNUP_ROLES: SignupRole[] = ["doctor", "patient", "coordinator"];
const CATEGORIES = ["Delivery", "Cardiology", "Orthopaedic", "Nephrology", "Neurology"];
const GENDERS = ["Male", "Female", "Other"] as const;

export default function SignupPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [role, setRole] = useState<SignupRole>("patient");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    designation: "",
    specialization: "",
    on_time: "08:00",
    off_time: "12:00",
    patient_name: "",
    category: "Delivery",
    age: "",
    gender: "Male" as (typeof GENDERS)[number],
    room: "",
    email: "",
    username: "",
    password: "",
  });

  useEffect(() => {
    if (!loading && user) {
      router.replace(ROLE_HOME[user.role]);
    }
  }, [user, loading, router]);

  const update = (field: keyof typeof form) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const age = Number(form.age);
    const room = Number(form.room);
    if (role === "patient" && (!Number.isInteger(age) || age < 0 || age > 150)) {
      setError("Age must be a whole number between 0 and 150.");
      return;
    }
    if (role === "patient" && (!Number.isInteger(room) || room < 0)) {
      setError("Room number must be a whole number.");
      return;
    }

    const payload =
      role === "doctor"
        ? {
            role,
            email: form.email,
            username: form.username,
            password: form.password,
            profile: {
              name: form.name,
              designation: form.designation,
              specialization: form.specialization,
              on_time: form.on_time,
              off_time: form.off_time,
            },
          }
        : {
            role,
            email: form.email,
            username: form.username,
            password: form.password,
            profile: {
              patient_name: form.patient_name,
              category: form.category,
              age,
              gender: form.gender,
              room,
            },
          };

    setSubmitting(true);
    try {
      await api<Signup>("/signups", { method: "POST", body: JSON.stringify(payload) });
      setSubmitted(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Request an account"
      subtitle="Create a doctor or patient account request. An administrator must approve it before you can sign in."
      footer={
        <>
          Already have an account? <Link href="/login">Sign in</Link>
        </>
      }
    >
      {submitted ? (
        <div>
          <div className="alert alert-success py-3">
            Your request has been submitted. An administrator will review it, and you can sign in once it is approved.
          </div>
          <Link href="/login" className="btn btn-brand w-100 py-2">
            Back to sign in
          </Link>
        </div>
      ) : (
        <>
          <div className="role-switch two mb-4" role="tablist" aria-label="Account type">
            {SIGNUP_ROLES.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={role === item}
                className={`role-switch-button${role === item ? " active" : ""}`}
                onClick={() => setRole(item)}
              >
                <i className={`fa ${ROLE_ICON[item]}`} aria-hidden="true" />
                <span>{ROLE_LABEL[item]}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {error && <div className="alert alert-danger py-2">{error}</div>}

            {role === "doctor" ? (
              <div className="row g-3 mb-3">
                <div className="col-12">
                  <label className="form-label" htmlFor="signup-name">
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={update("name")}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label" htmlFor="signup-designation">
                    Designation
                  </label>
                  <input
                    id="signup-designation"
                    type="text"
                    className="form-control"
                    value={form.designation}
                    onChange={update("designation")}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label" htmlFor="signup-specialization">
                    Specialization
                  </label>
                  <input
                    id="signup-specialization"
                    type="text"
                    className="form-control"
                    value={form.specialization}
                    onChange={update("specialization")}
                    maxLength={200}
                    required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label" htmlFor="signup-on-time">
                    On time
                  </label>
                  <input
                    id="signup-on-time"
                    type="time"
                    className="form-control"
                    value={form.on_time}
                    onChange={update("on_time")}
                    required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label" htmlFor="signup-off-time">
                    Off time
                  </label>
                  <input
                    id="signup-off-time"
                    type="time"
                    className="form-control"
                    value={form.off_time}
                    onChange={update("off_time")}
                    required
                  />
                </div>
              </div>
            ) : (
              <div className="row g-3 mb-3">
                <div className="col-12">
                  <label className="form-label" htmlFor="signup-patient-name">
                    Patient&apos;s name
                  </label>
                  <input
                    id="signup-patient-name"
                    type="text"
                    className="form-control"
                    value={form.patient_name}
                    onChange={update("patient_name")}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label" htmlFor="signup-category">
                    Category
                  </label>
                  <select
                    id="signup-category"
                    className="form-select"
                    value={form.category}
                    onChange={update("category")}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-4">
                  <label className="form-label" htmlFor="signup-age">
                    Age
                  </label>
                  <input
                    id="signup-age"
                    type="number"
                    className="form-control"
                    min={0}
                    max={150}
                    value={form.age}
                    onChange={update("age")}
                    required
                  />
                </div>
                <div className="col-4">
                  <label className="form-label" htmlFor="signup-gender">
                    Gender
                  </label>
                  <select
                    id="signup-gender"
                    className="form-select"
                    value={form.gender}
                    onChange={update("gender")}
                  >
                    {GENDERS.map((gender) => (
                      <option key={gender} value={gender}>
                        {gender}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-4">
                  <label className="form-label" htmlFor="signup-room">
                    Room
                  </label>
                  <input
                    id="signup-room"
                    type="number"
                    className="form-control"
                    min={0}
                    value={form.room}
                    onChange={update("room")}
                    required
                  />
                </div>
              </div>
            )}

            <hr style={{ borderColor: "rgba(255,255,255,.22)" }} />
            <h2 className="h6 mb-3">Login details</h2>

            <div className="input-group mb-3">
              <span className="input-group-text">
                <i className="fa fa-at" aria-hidden="true" />
              </span>
              <input
                type="email"
                className="form-control"
                placeholder="Email"
                value={form.email}
                onChange={update("email")}
                autoComplete="email"
                required
              />
            </div>

            <div className="input-group mb-3">
              <span className="input-group-text">
                <i className="fa fa-user" aria-hidden="true" />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Username"
                value={form.username}
                onChange={update("username")}
                minLength={3}
                maxLength={100}
                autoComplete="username"
                required
              />
            </div>

            <div className="input-group mb-2">
              <span className="input-group-text">
                <i className="fa fa-lock" aria-hidden="true" />
              </span>
              <input
                type="password"
                className="form-control"
                placeholder="Password"
                value={form.password}
                onChange={update("password")}
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
            </div>
            <p className="form-text text-white-50 mb-4">Use at least 8 characters.</p>

            <button type="submit" className="btn btn-brand w-100 py-2" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit for approval"}
            </button>
          </form>
        </>
      )}
    </AuthCard>
  );
}
