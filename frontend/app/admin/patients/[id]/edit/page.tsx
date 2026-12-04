"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import PatientForm from "@/components/PatientForm";
import { api, getErrorMessage } from "@/lib/api";
import type { Patient } from "@/lib/types";

export default function EditPatientPage() {
  const params = useParams<{ id: string }>();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<Patient>(`/patients/${params.id}`)
      .then((data) => {
        if (active) setPatient(data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1000 }}>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
          <h1 className="page-heading h2 mb-0">Edit Patient&apos;s Record</h1>
          <Link href="/admin/patients" className="btn btn-brand-light">
            Back to patients
          </Link>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {!patient && !error && (
          <div className="d-flex justify-content-center py-5">
            <div className="spinner-border text-light" role="status">
              <span className="visually-hidden">Loading patient...</span>
            </div>
          </div>
        )}

        {patient && <PatientForm mode="edit" patient={patient} redirectTo="/admin/patients" />}
      </div>
    </div>
  );
}
