"use client";

import { useEffect, useState } from "react";

import DoctorCard from "@/components/DoctorCard";
import { api, getErrorMessage } from "@/lib/api";
import type { Doctor } from "@/lib/types";

export default function DoctorTimetable() {
  const [doctors, setDoctors] = useState<Doctor[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<Doctor[]>("/doctors")
      .then((data) => {
        if (active) setDoctors(data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) return <div className="alert alert-danger">{error}</div>;

  if (!doctors) {
    return (
      <div className="d-flex justify-content-center py-5">
        <div className="spinner-border text-light" role="status">
          <span className="visually-hidden">Loading doctors...</span>
        </div>
      </div>
    );
  }

  if (doctors.length === 0) {
    return <div className="alert alert-info">No doctors have been added yet.</div>;
  }

  return (
    <div className="row g-4">
      {doctors.map((doctor) => (
        <div key={doctor.id} className="col-12 col-sm-6 col-xl-4">
          <DoctorCard doctor={doctor} />
        </div>
      ))}
    </div>
  );
}
