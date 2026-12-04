"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { api, getErrorMessage, profileImageUrl } from "@/lib/api";
import type { Patient } from "@/lib/types";

const CATEGORIES = ["Delivery", "Cardiology", "Orthopaedic", "Nephrology", "Neurology"];
const GENDERS = ["Male", "Female", "Other"] as const;

type PatientFormProps = {
  mode: "create" | "edit";
  patient?: Patient;
  redirectTo: string;
};

export default function PatientForm({ mode, patient, redirectTo }: PatientFormProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    patient_name: patient?.patient_name ?? "",
    category: patient?.category ?? "Delivery",
    age: patient ? String(patient.age) : "",
    gender: patient?.gender ?? ("Male" as (typeof GENDERS)[number]),
    room: patient?.room != null ? String(patient.room) : "",
    email: "",
    username: "",
    password: "",
  });
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState(() => profileImageUrl(patient?.image_url));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setImage(file);
    setPreview(file ? URL.createObjectURL(file) : profileImageUrl(patient?.image_url));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const age = Number(form.age);
    const room = Number(form.room);
    if (!Number.isInteger(age) || age < 0 || age > 150) {
      setError("Age must be a whole number between 0 and 150.");
      return;
    }
    if (!Number.isInteger(room) || room < 0) {
      setError("Room number must be a whole number.");
      return;
    }

    const body = new FormData();
    body.set("patient_name", form.patient_name);
    body.set("category", form.category);
    body.set("age", String(age));
    body.set("gender", form.gender);
    body.set("room", String(room));
    if (image) body.set("image", image);
    if (mode === "create") {
      body.set("email", form.email);
      body.set("username", form.username);
      body.set("password", form.password);
    }

    setSubmitting(true);
    try {
      const path = mode === "edit" && patient ? `/patients/${patient.id}` : "/patients";
      await api<Patient>(path, { method: mode === "edit" ? "PUT" : "POST", body });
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
          <label className="form-label" htmlFor="patient-name">
            Patient&apos;s Name
          </label>
          <input
            id="patient-name"
            type="text"
            className="form-control"
            value={form.patient_name}
            onChange={(event) =>
              setForm((current) => ({ ...current, patient_name: event.target.value }))
            }
            maxLength={100}
            required
          />
        </div>

        <div className="col-md-5">
          <label className="form-label" htmlFor="patient-category">
            Category
          </label>
          <select
            id="patient-category"
            className="form-select"
            value={form.category}
            onChange={(event) =>
              setForm((current) => ({ ...current, category: event.target.value }))
            }
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label className="form-label" htmlFor="patient-age">
            Age
          </label>
          <input
            id="patient-age"
            type="number"
            className="form-control"
            min={0}
            max={150}
            value={form.age}
            onChange={(event) => setForm((current) => ({ ...current, age: event.target.value }))}
            required
          />
        </div>

        <div className="col-md-4">
          <label className="form-label" htmlFor="patient-gender">
            Gender
          </label>
          <select
            id="patient-gender"
            className="form-select"
            value={form.gender}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                gender: event.target.value as (typeof GENDERS)[number],
              }))
            }
          >
            {GENDERS.map((gender) => (
              <option key={gender} value={gender}>
                {gender}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label className="form-label" htmlFor="patient-room">
            Room No
          </label>
          <input
            id="patient-room"
            type="number"
            className="form-control"
            min={0}
            value={form.room}
            onChange={(event) => setForm((current) => ({ ...current, room: event.target.value }))}
            required
          />
        </div>

        <div className="col-12">
          <label className="form-label" htmlFor="patient-image">
            Picture
          </label>
          <input
            id="patient-image"
            type="file"
            className="form-control"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImage}
          />
          <div className="form-text">
            JPG, PNG or WebP. Maximum 5 MB. Leave empty to use the default profile picture.
          </div>
        </div>
      </div>

      {mode === "create" && (
        <>
          <hr className="my-4" style={{ borderColor: "rgba(255,255,255,.25)" }} />
          <h2 className="h6 mb-3">Patient login account</h2>
          <p className="form-text mb-3">
            These credentials let the patient sign in and view their own hospital record.
          </p>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label" htmlFor="patient-email">
                Email
              </label>
              <input
                id="patient-email"
                type="email"
                className="form-control"
                value={form.email}
                onChange={(event) =>
                  setForm((current) => ({ ...current, email: event.target.value }))
                }
                autoComplete="off"
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="patient-username">
                Username
              </label>
              <input
                id="patient-username"
                type="text"
                className="form-control"
                value={form.username}
                onChange={(event) =>
                  setForm((current) => ({ ...current, username: event.target.value }))
                }
                minLength={3}
                maxLength={100}
                autoComplete="off"
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="patient-password">
                Password
              </label>
              <input
                id="patient-password"
                type="password"
                className="form-control"
                value={form.password}
                onChange={(event) =>
                  setForm((current) => ({ ...current, password: event.target.value }))
                }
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
            alt="Selected patient"
            style={{
              width: 130,
              height: 130,
              objectFit: "cover",
              objectPosition: "top center",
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
          {submitting ? "Saving..." : mode === "edit" ? "Save Changes" : "Save Patient"}
        </button>
      </div>
    </form>
  );
}
