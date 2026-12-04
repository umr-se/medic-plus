"use client";

import { useCallback, useEffect, useState } from "react";

import { api, getErrorMessage } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/roles";
import type { Signup } from "@/lib/types";

type Decision = "approve" | "reject";

function signupName(signup: Signup): string {
  return signup.role === "doctor"
    ? signup.profile.name ?? "Doctor"
    : signup.profile.patient_name ?? "Patient";
}

function SignupDetails({ signup }: { signup: Signup }) {
  const rows =
    signup.role === "doctor"
      ? [
          ["Designation", signup.profile.designation],
          ["Specialization", signup.profile.specialization],
          ["Schedule", `${signup.profile.on_time ?? ""} - ${signup.profile.off_time ?? ""}`],
        ]
      : [
          ["Category", signup.profile.category],
          ["Age", signup.profile.age != null ? String(signup.profile.age) : ""],
          ["Gender", signup.profile.gender],
          ["Room", signup.profile.room != null ? String(signup.profile.room) : ""],
        ];

  return (
    <dl className="row g-1 small mb-3">
      {rows.map(([label, value]) => (
        <div className="d-flex gap-2" key={label}>
          <dt className="col-5 text-muted fw-normal">{label}</dt>
          <dd className="col-7 mb-1 fw-semibold">{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function AdminSignupsPage() {
  const [signups, setSignups] = useState<Signup[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setSignups(await api<Signup[]>("/signups"));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (signup: Signup, action: Decision) => {
    const name = signupName(signup);
    const message =
      action === "approve"
        ? `Approve ${name}? The account will be created and they can sign in immediately.`
        : `Reject ${name}? The request will be deleted and no account will be created.`;
    if (!window.confirm(message)) return;

    setProcessing(`${action}:${signup.id}`);
    setError(null);
    setNotice(null);
    try {
      if (action === "approve") {
        await api<{ status: string; role: string; id: string }>(`/signups/${signup.id}/approve`, {
          method: "POST",
        });
        setNotice(`${name}'s account was approved. They can now sign in as a ${signup.role}.`);
      } else {
        await api<void>(`/signups/${signup.id}/reject`, { method: "POST" });
        setNotice(`${name}'s signup request was rejected and deleted.`);
      }
      setSignups((current) => (current ?? []).filter((item) => item.id !== signup.id));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1240 }}>
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <span className="role-pill role-admin">Administrator</span>
            <h1 className="page-heading h2 mt-2 mb-1">Approve Accounts</h1>
            <p className="text-white-50 mb-0">
              Review doctor and patient signup requests. Approving creates their account immediately; rejecting deletes the request.
            </p>
          </div>
          <button type="button" className="btn btn-brand" onClick={load}>
            <i className="fa fa-refresh me-2" aria-hidden="true" />
            Refresh
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {notice && <div className="alert alert-success">{notice}</div>}

        {signups === null ? (
          <div className="content-card p-5 text-center">
            <span className="spinner-border spinner-brand" role="status" aria-label="Loading" />
          </div>
        ) : signups.length === 0 ? (
          <div className="content-card p-5 text-center">
            <i className="fa fa-check-circle fa-2x mb-3" style={{ color: "var(--green)" }} aria-hidden="true" />
            <h2 className="h5 mb-2">No pending requests</h2>
            <p className="text-muted mb-0">New doctor and patient signup requests will appear here.</p>
          </div>
        ) : (
          <>
            <p className="text-white-50 mb-3">
              {signups.length} pending request{signups.length === 1 ? "" : "s"}
            </p>
            <div className="row g-4">
              {signups.map((signup) => {
                const approving = processing === `approve:${signup.id}`;
                const rejecting = processing === `reject:${signup.id}`;
                const busy = approving || rejecting;
                return (
                  <div className="col-12 col-lg-6" key={signup.id}>
                    <div className="content-card p-4 h-100 d-flex flex-column">
                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                        <span className={`role-pill role-${signup.role}`}>
                          {ROLE_LABEL[signup.role]}
                        </span>
                        <span className="text-muted small">
                          {new Date(signup.created_at).toLocaleString()}
                        </span>
                      </div>

                      <h2 className="h5 mb-1">{signupName(signup)}</h2>
                      <p className="text-muted small mb-3">
                        {signup.email} <span className="mx-1">·</span> @{signup.username}
                      </p>

                      <SignupDetails signup={signup} />

                      <div className="mt-auto d-flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn btn-brand"
                          disabled={busy}
                          onClick={() => decide(signup, "approve")}
                        >
                          <i className={`fa ${approving ? "fa-spinner fa-spin" : "fa-check"} me-2`} aria-hidden="true" />
                          {approving ? "Approving..." : "Approve"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-danger"
                          disabled={busy}
                          onClick={() => decide(signup, "reject")}
                        >
                          <i className={`fa ${rejecting ? "fa-spinner fa-spin" : "fa-times"} me-2`} aria-hidden="true" />
                          {rejecting ? "Rejecting..." : "Reject"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
