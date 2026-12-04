"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api, getErrorMessage, profileImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { RoomMe } from "@/lib/types";

export default function DoctorRoomsPage() {
  const { user } = useAuth();
  const [data, setData] = useState<RoomMe | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<RoomMe>("/rooms/me")
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1000 }}>
        <div className="mb-4">
          <h1 className="page-heading h2 mb-1">My Room</h1>
          <p className="text-white-50 mb-0">
            {user ? `Welcome, ${user.first_name}. ` : ""}Your assigned room and patient.
          </p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {!data && !error && (
          <div className="d-flex justify-content-center py-5">
            <div className="spinner-border text-light" role="status">
              <span className="visually-hidden">Loading room data...</span>
            </div>
          </div>
        )}

        {data && !data.room && (
          <div className="alert alert-info">
            You have not been assigned a room yet.
          </div>
        )}

        {data && data.room && (
          <div className="content-card p-4">
            <h2 className="h5 mb-3">Room {data.room}</h2>
            {data.patient ? (
              <div className="d-flex align-items-center gap-3">
                <img
                  className="patient-photo"
                  src={profileImageUrl(data.patient.image_url)}
                  alt={data.patient.patient_name}
                />
                <div>
                  <p className="info-label mb-0">Assigned Patient</p>
                  <p className="h5 mt-1 mb-0">{data.patient.patient_name}</p>
                </div>
              </div>
            ) : (
              <p className="text-muted">No patient assigned to this room yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
