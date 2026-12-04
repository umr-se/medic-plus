"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api, getErrorMessage, profileImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Patient } from "@/lib/types";

export default function PatientDashboardPage() {
  const { user } = useAuth();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<Patient>("/patients/me")
      .then((data) => {
        if (active) setPatient(data);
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
      <div className="container-fluid" style={{ maxWidth: 1000 }}>
        <div className="mb-4">
          <span className="role-pill role-patient">Patient</span>
          <h1 className="page-heading h2 mt-2 mb-1">My Record</h1>
          <p className="text-white-50 mb-0">
            {user ? `Welcome, ${user.first_name}. ` : ""}Your current hospital record.
          </p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {!patient && !error && (
          <div className="d-flex justify-content-center py-5">
            <div className="spinner-border text-light" role="status">
              <span className="visually-hidden">Loading record...</span>
            </div>
          </div>
        )}

        {patient && (
          <div className="content-card p-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
              <div className="d-flex align-items-center gap-3">
                {patient.image_url ? (
                  <img
                    className="patient-photo"
                    src={profileImageUrl(patient.image_url)}
                    alt={patient.patient_name}
                  />
                ) : (
                  <span className="patient-photo d-inline-flex align-items-center justify-content-center">
                    <i className="fa fa-user fa-2x" aria-hidden="true" />
                  </span>
                )}
                <div>
                  <h2 className="h4 mb-1">{patient.patient_name}</h2>
                  <p className="text-muted mb-0">{patient.category} patient</p>
                </div>
              </div>
                <span className="badge text-bg-success fs-6">Room {patient.room ?? "Not Assigned"}</span>
            </div>

            <div className="row g-3">
              <div className="col-sm-6 col-lg-3">
                <div className="info-tile">
                  <i className="fa fa-user" aria-hidden="true" />
                  <div>
                    <span className="info-label">Age</span>
                    <strong>{patient.age}</strong>
                  </div>
                </div>
              </div>
              <div className="col-sm-6 col-lg-3">
                <div className="info-tile">
                  <i className="fa fa-venus-mars" aria-hidden="true" />
                  <div>
                    <span className="info-label">Gender</span>
                    <strong>{patient.gender}</strong>
                  </div>
                </div>
              </div>
              <div className="col-sm-6 col-lg-3">
                <div className="info-tile">
                  <i className="fa fa-stethoscope" aria-hidden="true" />
                  <div>
                    <span className="info-label">Category</span>
                    <strong>{patient.category}</strong>
                  </div>
                </div>
              </div>
              <div className="col-sm-6 col-lg-3">
                <div className="info-tile">
                  <i className="fa fa-bed" aria-hidden="true" />
                  <div>
                    <span className="info-label">Room</span>
                    <strong>{patient.room ?? "Not Assigned"}</strong>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-muted mt-4 mb-3">
              Need to see a consultant? Check the doctors timetable for available hours.
            </p>
            <Link href="/patient/doctors" className="btn btn-brand">
              <i className="fa fa-calendar me-2" aria-hidden="true" />
              View doctors timetable
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
