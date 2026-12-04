"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { api, getErrorMessage } from "@/lib/api";
import type { Doctor, Patient, RoomAssignment } from "@/lib/types";

export default function AdminRoomsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [rooms, setRooms] = useState<RoomAssignment[] | null>(null);
  const [doctorId, setDoctorId] = useState("");
  const [patientId, setPatientId] = useState("");
  const [room, setRoom] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [doctorList, patientList, roomList] = await Promise.all([
        api<Doctor[]>("/doctors"),
        api<Patient[]>("/patients"),
        api<RoomAssignment[]>("/rooms"),
      ]);
      setDoctors(doctorList);
      setPatients(patientList);
      setRooms(roomList);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleAssign = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!doctorId || !patientId) {
      setError("Please select a doctor and a patient.");
      return;
    }
    const roomNumber = Number(room);
    if (!Number.isInteger(roomNumber) || roomNumber < 0 || roomNumber > 10000) {
      setError("Room number must be a whole number between 0 and 10000.");
      return;
    }
    setSaving(true);
    try {
      await api("/rooms", { method: "POST", body: JSON.stringify({ doctor_id: doctorId, patient_id: patientId, room: roomNumber }) });
      setRoom("");
      setDoctorId("");
      setPatientId("");
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
    finally {
      setSaving(false);
    }
  };

  const handleClear = async (roomNumber: number) => {
    if (!window.confirm(`Clear room ${roomNumber}? This will unassign the doctor and patient from this room.`)) return;
    try {
      await api(`/rooms/${roomNumber}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1240 }}>
        <h1 className="page-heading h2 mb-4">Rooms Allotment</h1>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="content-card p-4 mb-4">
          <h2 className="h5 mb-3">Assign a Room</h2>
          <form className="row g-3" onSubmit={handleAssign}>
            <div className="col-md-4">
              <label className="form-label" htmlFor="doctor-select">Doctor</label>
              <select id="doctor-select" className="form-select" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                <option value="">Select Doctor</option>
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>{doc.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="patient-select">Patient</label>
              <select id="patient-select" className="form-select" value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                <option value="">Select Patient</option>
                {patients.map((pat) => (
                  <option key={pat.id} value={pat.id}>{pat.patient_name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label" htmlFor="room-number">Room No.</label>
              <input id="room-number" type="number" className="form-control" value={room} onChange={(e) => setRoom(e.target.value)} min={0} max={10000} required />
            </div>
            <div className="col-md-2 d-flex align-items-end">
              <button type="submit" className="btn btn-brand w-100" disabled={saving}>
                {saving ? "Assigning..." : "Assign"}
              </button>
            </div>
          </form>
        </div>

        <h2 className="h5 mb-3 text-white">Current Assignments</h2>

        {!rooms && !error && (
          <div className="d-flex justify-content-center py-5">
            <div className="spinner-border text-light" role="status">
              <span className="visually-hidden">Loading rooms...</span>
            </div>
          </div>
        )}

        {rooms && rooms.length === 0 && (
          <div className="alert alert-info">
            No rooms assigned yet. Start by assigning a doctor and patient above.
          </div>
        )}

        {rooms && rooms.length > 0 && (
          <div className="table-responsive content-card">
            <table className="table record-table align-middle">
              <thead>
                <tr>
                  <th scope="col">Room</th>
                  <th scope="col">Doctor</th>
                  <th scope="col">Patient</th>
                  <th scope="col" className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((roomAssign) => (
                  <tr key={roomAssign.room}>
                    <td>{roomAssign.room}</td>
                    <td>
                      {roomAssign.doctor ? (
                        <Link href={`/admin/doctors/${roomAssign.doctor.id}/edit`} className="fw-semibold">
                          {roomAssign.doctor.name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {roomAssign.patient ? (
                        <Link href={`/admin/patients/${roomAssign.patient.id}/edit`} className="fw-semibold">
                          {roomAssign.patient.patient_name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-delete"
                        onClick={() => handleClear(roomAssign.room)}
                      >
                        Clear
                      </button>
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
