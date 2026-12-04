"use client";

import { useEffect, useState } from "react";

const TEAM = [
  {
    name: "Muhammad Awais",
    roll: "FA20-BSE-034",
    phone: "03076844547",
    image: "/images/pp2.jpg",
  },
  {
    name: "Huzaifa Khan",
    roll: "FA20-BSE-033",
    phone: "03371638220",
    image: "/images/pp.jpg",
  },
  {
    name: "Muhammad Umer Saleem",
    roll: "FA20-BSE-026",
    phone: "03049566480",
    image: "/images/pp1.jpg",
  },
];

export default function AboutTeam() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % TEAM.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  const go = (direction: number) => {
    setActive((current) => (current + direction + TEAM.length) % TEAM.length);
  };

  return (
    <div className="team-carousel">
      {TEAM.map((member, index) => (
        <div key={member.roll} className={`team-slide${index === active ? " active" : ""}`}>
          <img src={member.image} alt={member.name} />
          <div className="team-caption">
            <h2>{member.name}</h2>
            <p>{member.roll}</p>
            <p>{member.phone}</p>
          </div>
        </div>
      ))}

      <button type="button" className="carousel-control prev" onClick={() => go(-1)} aria-label="Previous team member">
        <i className="fa fa-chevron-left" aria-hidden="true" />
      </button>
      <button type="button" className="carousel-control next" onClick={() => go(1)} aria-label="Next team member">
        <i className="fa fa-chevron-right" aria-hidden="true" />
      </button>

      <div className="carousel-dots">
        {TEAM.map((member, index) => (
          <button
            key={member.roll}
            type="button"
            className={`carousel-dot${index === active ? " active" : ""}`}
            onClick={() => setActive(index)}
            aria-label={`Show ${member.name}`}
          />
        ))}
      </div>
    </div>
  );
}
