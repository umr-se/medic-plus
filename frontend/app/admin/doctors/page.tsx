"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { api, getErrorMessage, profileImageUrl } from "@/lib/api";
import type { Doctor } from "@/lib/types";

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setDoctors(await api<Doctor[]>("/doctors"));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (doctor: Doctor) => {
    if (!window.confirm(`Delete ${doctor.name}? Their login account will also be removed.`)) return;
    setDeletingId(doctor.id);
    setError(null);
    try {
      await api<void>(`/doctors/${doctor.id}`, { method: "DELETE" });
      setDoctors((current) => current?.filter((item) => item.id !== doctor.id) ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1240 }}>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
          <div>
            <h1 className="page-heading h2 mb-1">Doctors Time Table</h1>
            <p className="text-white-50 mb-0">View, edit or delete doctors saved in the system.</p>
          </div>
          <Link href="/admin/doctors/new" className="btn btn-brand">
            <i className="fa fa-user-md me-2" aria-hidden="true" />
            Add Doctor
          </Link>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {!doctors && !error && (
          <div className="d-flex justify-content-center py-5">
            <div className="spinner-border text-light" role="status">
              <span className="visually-hidden">Loading doctors...</span>
            </div>
          </div>
        )}

        {doctors && doctors.length === 0 && (
          <div className="alert alert-info">
            No doctors have been added yet. <Link href="/admin/doctors/new">Add the first doctor</Link>.
          </div>
        )}

        {doctors && doctors.length > 0 && (
          <div className="table-responsive content-card">
            <table className="table record-table align-middle">
              <thead>
                <tr>
                  <th scope="col">Photo</th>
                  <th scope="col">Name</th>
                  <th scope="col">Designation</th>
                  <th scope="col">Specialization</th>
                  <th scope="col">Schedule</th>
                  <th scope="col" className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doctor) => (
                  <tr key={doctor.id}>
                    <td>
                      <img
                        src={profileImageUrl(doctor.image_url)}
                        alt={doctor.name}
                        className="table-avatar"
                      />
                    </td>
                    <td className="fw-semibold">{doctor.name}</td>
                    <td>{doctor.designation}</td>
                    <td>{doctor.specialization}</td>
                    <td>
                      <i className="fa fa-clock-o me-1" aria-hidden="true" />
                      {doctor.on_time} to {doctor.off_time}
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-2">
                        <Link
                          href={`/admin/doctors/${doctor.id}/edit`}
                          className="btn btn-sm btn-brand"
                        >
                          <i className="fa fa-pencil me-1" aria-hidden="true" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-sm btn-brand btn-delete"
                          onClick={() => handleDelete(doctor)}
                          disabled={deletingId === doctor.id}
                        >
                          <i className="fa fa-trash me-1" aria-hidden="true" />
                          {deletingId === doctor.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
