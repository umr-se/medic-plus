"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import AuthCard from "@/components/AuthCard";
import { getErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE_HOME, ROLE_ICON, ROLE_LABEL } from "@/lib/roles";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["admin", "doctor", "patient", "coordinator"];

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [role, setRole] = useState<Role>("admin");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(ROLE_HOME[user.role]);
    }
  }, [user, loading, router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const current = await login({ role, identifier, password });
      router.replace(ROLE_HOME[current.role]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Sign in to Medic+"
      subtitle="Choose your role and sign in to your dashboard."
      footer={
        <>
          New doctor or patient? <Link href="/signup">Request an account</Link>
        </>
      }
    >
      <div className="role-switch mb-4" role="tablist" aria-label="Account role">
        {ROLES.map((item) => (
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

        <label htmlFor="login-identifier" className="form-label">
          Enter username or email
        </label>
        <div className="input-group mb-3">
          <span className="input-group-text">
            <i className="fa fa-user" aria-hidden="true" />
          </span>
          <input
            id="login-identifier"
            type="text"
            className="form-control"
            placeholder="Username or email"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <div className="input-group mb-4">
          <span className="input-group-text">
            <i className="fa fa-lock" aria-hidden="true" />
          </span>
          <input
            type="password"
            className="form-control"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        <button type="submit" className="btn btn-brand w-100 py-2" disabled={submitting}>
          {submitting ? "Signing in..." : `Login as ${ROLE_LABEL[role]}`}
        </button>
      </form>
    </AuthCard>
  );
}
