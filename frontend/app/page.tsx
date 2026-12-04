"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/roles";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    router.replace(user ? ROLE_HOME[user.role] : "/login");
  }, [user, loading, router]);

  return (
    <div className="screen-loader">
      <div className="spinner-border spinner-brand" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
    </div>
  );
}
