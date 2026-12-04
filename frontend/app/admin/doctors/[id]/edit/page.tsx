"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import DoctorForm from "@/components/DoctorForm";
import { api, getErrorMessage } from "@/lib/api";
import type { Doctor } from "@/lib/types";

export default function EditDoctorPage() {
  const params = useParams<{ id: string }>();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<Doctor>(`/doctors/${params.id}`)
      .then((data) => {
        if (active) setDoctor(data);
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
          <h1 className="page-heading h2 mb-0">Edit Doctor&apos;s Record</h1>
          <Link href="/admin/doctors" className="btn btn-brand-light">
            Back to doctors
          </Link>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {!doctor && !error && (
          <div className="d-flex justify-content-center py-5">
            <div className="spinner-border text-light" role="status">
              <span className="visually-hidden">Loading doctor...</span>
            </div>
          </div>
        )}

        {doctor && <DoctorForm mode="edit" doctor={doctor} redirectTo="/admin/doctors" />}
      </div>
    </div>
  );
}
