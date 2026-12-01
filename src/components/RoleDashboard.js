"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function RoleDashboard({ role, title, children }) {
  const router = useRouter();

  const [profile, setProfile] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        setMessage(error.message);
        return;
      }

      if (!data) {
        router.replace("/setup-profile");
        return;
      }

      if (data.role !== role) {
        router.replace("/dashboard");
        return;
      }

      setProfile(data);
    }

    loadProfile();
  }, [router, role]);

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
      return;
    }

    router.replace("/login");
  }

  if (!profile) {
    return <p className="p-8">{message || "Loading..."}</p>;
  }

  return (
    <main className="min-h-screen bg-green-50 text-gray-900">

      <header className="bg-green-800 text-white p-5 flex justify-between items-center">
        <h1 className="text-2xl font-bold">ResQMeal</h1>

        <button
          onClick={logout}
          className="bg-red-600 px-4 py-2 rounded"
        >
          Logout
        </button>
      </header>

      <div className="max-w-6xl mx-auto p-6">

        <h2 className="text-3xl font-bold">{title}</h2>

        <p className="mt-2">Welcome, {profile.name}</p>

        <p className="text-sm text-gray-600">
          Verification: {profile.verification_status}
        </p>

        <p className="text-red-600">{message}</p>

        <div className="mt-8">
          {children}
        </div>

      </div>
    </main>
  );
}