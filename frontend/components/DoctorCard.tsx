import { profileImageUrl } from "@/lib/api";
import type { Doctor } from "@/lib/types";

export default function DoctorCard({ doctor }: { doctor: Doctor }) {
  return (
    <article className="doctor-card h-100">
      <img className="doctor-photo" src={profileImageUrl(doctor.image_url)} alt={doctor.name} />
      <div className="doctor-body">
        <h5>{doctor.name}</h5>
        <p className="doctor-designation">{doctor.designation}</p>
        <p className="doctor-specialization">{doctor.specialization}</p>
        <p className="doctor-timing">
          <i className="fa fa-clock-o me-1" aria-hidden="true" />
          {doctor.on_time} to {doctor.off_time}
        </p>
      </div>
    </article>
  );
}
