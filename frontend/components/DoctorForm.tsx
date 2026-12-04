"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { api, getErrorMessage, profileImageUrl } from "@/lib/api";
import type { Doctor } from "@/lib/types";

type DoctorFormProps = {
  mode: "create" | "edit";
  doctor?: Doctor;
  redirectTo: string;
};

export default function DoctorForm({ mode, doctor, redirectTo }: DoctorFormProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: doctor?.name ?? "",
    designation: doctor?.designation ?? "",
    specialization: doctor?.specialization ?? "",
    on_time: doctor?.on_time ?? "08:00",
    off_time: doctor?.off_time ?? "12:00",
    email: "",
    username: "",
    password: "",
  });
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState(() => profileImageUrl(doctor?.image_url));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setImage(file);
    setPreview(file ? URL.createObjectURL(file) : profileImageUrl(doctor?.image_url));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);


    const body = new FormData();
    body.set("name", form.name);
    body.set("designation", form.designation);
    body.set("specialization", form.specialization);
    body.set("on_time", form.on_time);
    body.set("off_time", form.off_time);
    if (image) body.set("image", image);
    if (mode === "create") {
      body.set("email", form.email);
      body.set("username", form.username);
      body.set("password", form.password);
    }

    setSubmitting(true);
    try {
      const path = mode === "edit" && doctor ? `/doctors/${doctor.id}` : "/doctors";
      await api<Doctor>(path, { method: mode === "edit" ? "PUT" : "POST", body });
      router.push(redirectTo);
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="row g-3">
        <div className="col-md-7">
          <label className="form-label" htmlFor="doctor-name">
            Doctor&apos;s Name
          </label>
          <input
            id="doctor-name"
            type="text"
            className="form-control"
            value={form.name}
            onChange={update("name")}
            maxLength={100}
            required
          />
        </div>

        <div className="col-md-5">
          <label className="form-label" htmlFor="doctor-designation">
            Designation
          </label>
          <input
            id="doctor-designation"
            type="text"
            className="form-control"
            value={form.designation}
            onChange={update("designation")}
            maxLength={100}
            required
          />
        </div>

        <div className="col-md-7">
          <label className="form-label" htmlFor="doctor-specialization">
            Specialization
          </label>
          <input
            id="doctor-specialization"
            type="text"
            className="form-control"
            value={form.specialization}
            onChange={update("specialization")}
            maxLength={200}
            required
          />
        </div>

        <div className="col-md-5">
          <label className="form-label" htmlFor="doctor-image">
            Picture
          </label>
          <input
            id="doctor-image"
            type="file"
            className="form-control"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImage}
          />
          <div className="form-text">
            JPG, PNG or WebP. Maximum 5 MB. Leave empty to use the default profile picture.
          </div>
        </div>

        <div className="col-md-6">
          <label className="form-label" htmlFor="doctor-on-time">
            On Time
          </label>
          <input
            id="doctor-on-time"
            type="time"
            className="form-control"
            value={form.on_time}
            onChange={update("on_time")}
            required
          />
        </div>

        <div className="col-md-6">
          <label className="form-label" htmlFor="doctor-off-time">
            Off Time
          </label>
          <input
            id="doctor-off-time"
            type="time"
            className="form-control"
            value={form.off_time}
            onChange={update("off_time")}
            required
          />
        </div>
      </div>

      {mode === "create" && (
        <>
          <hr className="my-4" style={{ borderColor: "rgba(255,255,255,.25)" }} />
          <h2 className="h6 mb-3">Doctor login account</h2>
          <p className="form-text mb-3">
            These credentials let the doctor sign in and view their own profile and timetable.
          </p>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label" htmlFor="doctor-email">
                Email
              </label>
              <input
                id="doctor-email"
                type="email"
                className="form-control"
                value={form.email}
                onChange={update("email")}
                autoComplete="off"
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="doctor-username">
                Username
              </label>
              <input
                id="doctor-username"
                type="text"
                className="form-control"
                value={form.username}
                onChange={update("username")}
                minLength={3}
                maxLength={100}
                autoComplete="off"
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="doctor-password">
                Password
              </label>
              <input
                id="doctor-password"
                type="password"
                className="form-control"
                value={form.password}
                onChange={update("password")}
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
            </div>
          </div>
        </>
      )}

      {preview && (
        <div className="mt-4">
          <p className="form-label mb-2">Preview</p>
          <img
            src={preview}
            alt="Selected doctor"
            style={{
              width: 130,
              height: 130,
              objectFit: "cover",
              borderRadius: 12,
              border: "3px solid rgba(255,255,255,.5)",
            }}
          />
        </div>
      )}

      <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
        <Link href={redirectTo} className="btn btn-brand-light">
          Cancel
        </Link>
        <button type="submit" className="btn btn-brand" disabled={submitting}>
          {submitting ? "Saving..." : mode === "edit" ? "Save Changes" : "Save Doctor"}
        </button>
      </div>
    </form>
  );
}
