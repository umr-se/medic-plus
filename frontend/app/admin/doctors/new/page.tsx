import DoctorForm from "@/components/DoctorForm";

export default function AddDoctorPage() {
  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1000 }}>
        <h1 className="page-heading h2 mb-4">Add Doctor&apos;s Record</h1>
        <DoctorForm mode="create" redirectTo="/admin/doctors" />
      </div>
    </div>
  );
}
