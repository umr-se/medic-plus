import AboutTeam from "@/components/AboutTeam";

export default function AboutSection() {
  return (
    <div className="page-bg">
      <div className="container-fluid" style={{ maxWidth: 1240 }}>
        <div className="mb-4">
          <h1 className="page-heading h2 mb-1">About Us</h1>
          <p className="text-white-50 mb-0">The team behind the Medic+ hospital management system.</p>
        </div>
        <AboutTeam />
      </div>
    </div>
  );
}
