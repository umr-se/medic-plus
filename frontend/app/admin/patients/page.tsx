"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { api, getErrorMessage, profileImageUrl } from "@/lib/api";
import type { Patient } from "@/lib/types";

export default function AdminPatientsPage() {
  const [patients, setPatients] = useState<Patient[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setPatients(await api<Patient[]>("/patients"));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (patient: Patient) => {
    if (!window.confirm(`Delete ${patient.patient_name}? Their login account will also be removed.`)) return;
    setDeletingId(patient.id);
    setError(null);
    try {
      await api<void>(`/patients/${patient.id}`, { method: "DELETE" });
      setPatients((current) => current?.filter((item) => item.id !== patient.id) ?? null);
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
            <h1 className="page-heading h2 mb-1">Patient&apos;s Record</h1>
            <p className="text-white-50 mb-0">View, edit or delete patients saved in the system.</p>
          </div>
          <Link href="/admin/patients/new" className="btn btn-brand">
            <i className="fa fa-user-plus me-2" aria-hidden="true" />
            Add Patient
          </Link>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {!patients && !error && (
          <div className="d-flex justify-content-center py-5">
            <div className="spinner-border text-light" role="status">
              <span className="visually-hidden">Loading patients...</span>
            </div>
          </div>
        )}

        {patients && patients.length === 0 && (
          <div className="alert alert-info">
            No patient records yet. <Link href="/admin/patients/new">Add the first patient</Link>.
          </div>
        )}

        {patients && patients.length > 0 && (
          <div className="table-responsive content-card">
            <table className="table record-table align-middle">
              <thead>
                <tr>
                  <th scope="col">Id</th>
                  <th scope="col">Photo</th>
                  <th scope="col">Patient&apos;s Name</th>
                  <th scope="col">Category</th>
                  <th scope="col">Age</th>
                  <th scope="col">Gender</th>
                  <th scope="col">Room No</th>
                  <th scope="col" className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((patient, index) => (
                  <tr key={patient.id}>
                    <td>{index + 1}</td>
                    <td>
                      <img
                        src={profileImageUrl(patient.image_url)}
                        alt={patient.patient_name}
                        className="table-avatar"
                      />
                    </td>
                    <td className="fw-semibold">{patient.patient_name}</td>
                    <td>{patient.category}</td>
                    <td>{patient.age}</td>
                    <td>{patient.gender}</td>
                    <td>{patient.room ?? "—"}</td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-2">
                        <Link
                          href={`/admin/patients/${patient.id}/edit`}
                          className="btn btn-sm btn-brand"
                        >
                          <i className="fa fa-pencil me-1" aria-hidden="true" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-sm btn-brand btn-delete"
                          onClick={() => handleDelete(patient)}
                          disabled={deletingId === patient.id}
                        >
                          <i className="fa fa-trash me-1" aria-hidden="true" />
                          {deletingId === patient.id ? "Deleting..." : "Delete"}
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
