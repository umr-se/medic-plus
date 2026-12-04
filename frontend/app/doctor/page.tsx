"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api, getErrorMessage, profileImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Doctor } from "@/lib/types";

export default function DoctorDashboardPage() {
  const { user } = useAuth();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [savingImage, setSavingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<Doctor>("/doctors/me")
      .then((data) => {
        if (active) setDoctor(data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const handleImageUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!image) {
      setError("Choose a JPG, PNG, or WebP image first.");
      return;
    }

    setError(null);
    setSavingImage(true);
    try {
      const body = new FormData();
      body.set("image", image);
      setDoctor(await api<Doctor>("/doctors/me/image", { method: "PUT", body }));
      setImage(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingImage(false);
    }
  };

  const handleUseDefaultImage = async () => {
    setError(null);
    setSavingImage(true);
    try {
      setDoctor(await api<Doctor>("/doctors/me/image", { method: "DELETE" }));
      setImage(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingImage(false);
    }
  };

  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1100 }}>
        <div className="mb-4">
          <span className="role-pill role-doctor">Doctor</span>
          <h1 className="page-heading h2 mt-2 mb-1">My Profile</h1>
          <p className="text-white-50 mb-0">
            {user ? `Welcome, ${user.first_name}. ` : ""}Your profile and duty schedule.
          </p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {!doctor && !error && (
          <div className="d-flex justify-content-center py-5">
            <div className="spinner-border text-light" role="status">
              <span className="visually-hidden">Loading profile...</span>
            </div>
          </div>
        )}

        {doctor && (
          <div className="row g-4">
            <div className="col-lg-5">
              <div className="content-card profile-card h-100">
                <img className="profile-photo" src={profileImageUrl(doctor.image_url)} alt={doctor.name} />
                <div className="p-4">
                  <h2 className="h4 mb-1">{doctor.name}</h2>
                  <p className="text-muted mb-3">{doctor.designation}</p>
                  <p className="mb-0">
                    <span className="info-label">Specialization</span>
                    {doctor.specialization}
                  </p>

                  <form className="mt-4" onSubmit={handleImageUpload}>
                    <label className="form-label" htmlFor="doctor-profile-image">
                      Profile picture
                    </label>
                    <input
                      id="doctor-profile-image"
                      type="file"
                      className="form-control"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => setImage(event.target.files?.[0] ?? null)}
                      disabled={savingImage}
                    />
                    <div className="form-text">JPG, PNG or WebP. Maximum 5 MB.</div>
                    <div className="d-flex flex-wrap gap-2 mt-3">
                      <button type="submit" className="btn btn-brand" disabled={!image || savingImage}>
                        <i className="fa fa-upload me-2" aria-hidden="true" />
                        {savingImage ? "Saving..." : "Update picture"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-brand-light"
                        onClick={() => void handleUseDefaultImage()}
                        disabled={!doctor.image_url || savingImage}
                      >
                        <i className="fa fa-user me-2" aria-hidden="true" />
                        Use default picture
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>

            <div className="col-lg-7">
              <div className="content-card p-4 h-100">
                <h2 className="h5 mb-3">Duty schedule</h2>
                <div className="row g-3">
                  <div className="col-sm-6">
                    <div className="info-tile">
                      <i className="fa fa-clock-o" aria-hidden="true" />
                      <div>
                        <span className="info-label">On time</span>
                        <strong>{doctor.on_time}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="col-sm-6">
                    <div className="info-tile">
                      <i className="fa fa-clock-o" aria-hidden="true" />
                      <div>
                        <span className="info-label">Off time</span>
                        <strong>{doctor.off_time}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-muted mt-4 mb-3">
                  You can view the full doctors timetable to see your colleagues&apos; schedules.
                </p>
                <Link href="/doctor/timetable" className="btn btn-brand">
                  <i className="fa fa-calendar me-2" aria-hidden="true" />
                  View doctors timetable
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
