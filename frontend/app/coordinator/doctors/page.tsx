import DoctorTimetable from "@/components/DoctorTimetable";

export default function CoordinatorDoctorsPage() {
  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1240 }}>
        <div className="mb-4">
          <h1 className="page-heading h2 mb-1">Doctors Time Table</h1>
          <p className="text-white-50 mb-0">Consultants and their available hours.</p>
        </div>
        <DoctorTimetable />
      </div>
    </div>
  );
}
