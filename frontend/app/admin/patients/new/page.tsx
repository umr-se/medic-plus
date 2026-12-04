import PatientForm from "@/components/PatientForm";

export default function AddPatientPage() {
  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1000 }}>
        <h1 className="page-heading h2 mb-4">Add Patient&apos;s Record</h1>
        <PatientForm mode="create" redirectTo="/admin/patients" />
      </div>
    </div>
  );
}
