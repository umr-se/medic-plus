"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Doctor, Patient, Signup } from "@/lib/types";

type Stats = { doctors: number; patients: number; pending: number };

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([api<Doctor[]>("/doctors"), api<Patient[]>("/patients"), api<Signup[]>("/signups")])
      .then(([doctors, patients, signups]) => {
        if (active) {
          setStats({ doctors: doctors.length, patients: patients.length, pending: signups.length });
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1240 }}>
        <div className="mb-4">
          <span className="role-pill role-admin">Administrator</span>
          <h1 className="page-heading h2 mt-2 mb-1">Admin Dashboard</h1>
          <p className="text-white-50 mb-0">
            {user ? `Welcome back, ${user.first_name}. ` : ""}Manage doctors, patients and their login accounts.
          </p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="row g-4 mb-4">
          <div className="col-md-4">
            <div className="stat-card">
              <div className="stat-icon"><i className="fa fa-user-md" aria-hidden="true" /></div>
              <div>
                <div className="stat-value">{stats ? stats.doctors : "—"}</div>
                <div className="stat-label">Doctors in the system</div>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stat-card">
              <div className="stat-icon"><i className="fa fa-address-book-o" aria-hidden="true" /></div>
              <div>
                <div className="stat-value">{stats ? stats.patients : "—"}</div>
                <div className="stat-label">Patients in the system</div>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stat-card">
              <div className="stat-icon"><i className="fa fa-check-circle" aria-hidden="true" /></div>
              <div>
                <div className="stat-value">{stats ? stats.pending : "—"}</div>
                <div className="stat-label">Pending signup requests</div>
              </div>
            </div>
          </div>
        </div>

        <div className="content-card p-4">
          <h2 className="h5 mb-3">Manage records</h2>
          <div className="d-flex flex-wrap gap-2">
            <Link href="/admin/doctors" className="btn btn-brand">
              <i className="fa fa-calendar me-2" aria-hidden="true" />
              View doctors
            </Link>
            <Link href="/admin/patients" className="btn btn-brand">
              <i className="fa fa-address-book-o me-2" aria-hidden="true" />
              View patients
            </Link>
            <Link href="/admin/signups" className="btn btn-brand">
              <i className="fa fa-check-circle me-2" aria-hidden="true" />
              Approve accounts
            </Link>
            <Link href="/admin/doctors/new" className="btn btn-outline-success">
              <i className="fa fa-user-md me-2" aria-hidden="true" />
              Add doctor
            </Link>
            <Link href="/admin/patients/new" className="btn btn-outline-success">
              <i className="fa fa-user-plus me-2" aria-hidden="true" />
              Add patient
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
