"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
    return (
      <main className="min-h-screen flex items-center justify-center bg-green-50">
        <p className="text-green-800 font-medium">
          {message || "Loading your workspace..."}
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8faf9] text-gray-900">

      <header className="bg-white border-b border-green-100">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap justify-between items-center gap-4">

          <Link
            href={`/dashboard/${role}`}
            className="text-2xl font-bold text-green-950"
          >
            ResQ<span className="text-green-600">Meal</span>
          </Link>

          <nav className="flex items-center flex-wrap gap-3 sm:gap-6">

            <Link
              href={`/dashboard/${role}`}
              className="text-sm font-medium text-gray-600 hover:text-green-700"
            >
              Dashboard
            </Link>

            <Link
              href="/dashboard/notifications"
              className="text-sm font-medium text-gray-600 hover:text-green-700"
            >
              Notifications
            </Link>

            <button
              onClick={logout}
              className="border border-red-200 text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg text-sm font-semibold transition"
            >
              Logout
            </button>

          </nav>

        </div>

      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
              {role} workspace
            </p>

            <h2 className="text-3xl font-bold text-green-950 mt-2">
              {title}
            </h2>

            <p className="text-gray-500 mt-2">
              Welcome, {profile.name}
            </p>

          </div>

          <div className="flex items-center gap-3">

            <div className="w-11 h-11 rounded-full bg-green-100 text-green-800 flex items-center justify-center font-bold text-lg">
              {profile.name.charAt(0).toUpperCase()}
            </div>

            <div>
              <p className="text-sm font-semibold">
                {profile.name}
              </p>

              <span
                className={`inline-block text-xs font-medium px-2 py-1 rounded-full mt-1 ${
                  profile.verification_status === "verified"
                    ? "bg-green-100 text-green-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {profile.verification_status === "verified"
                  ? "Verified"
                  : "Unverified"}
              </span>
            </div>

          </div>

        </div>

        {message && (
          <p role="alert" className="mt-4 bg-red-50 text-red-700 p-3 rounded-lg text-sm">
            {message}
          </p>
        )}

        <div className="mt-8">
          {children}
        </div>

        <footer className="border-t border-gray-200 mt-12 pt-6 flex flex-wrap justify-between gap-3 text-xs text-gray-500">

          <p>© 2026 ResQMeal</p>

          <p>Less waste. More meals.</p>

        </footer>

      </div>

    </main>
  );
}