"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import RoleDashboard from "@/components/RoleDashboard";
import NotificationCard from "@/components/NotificationCard";
import useRealtimeUpdates from "@/hooks/useRealtimeUpdates";

export default function NGODashboard() {

  const [availableCount, setAvailableCount] = useState(0);

  async function loadCount() {
    const { count, error } = await supabase
      .from("donations")
      .select("id", { count: "exact", head: true })
      .eq("status", "available")
      .gt("remaining_quantity", 0)
      .gt("pickup_deadline", new Date().toISOString());

    if (!error) {
      setAvailableCount(count || 0);
    } else {
      console.error(error.message);
    }
  }

  useEffect(() => {
    loadCount();
  }, []);

  useRealtimeUpdates(
    "ngo-dashboard-count",
    ["donations", "claims"],
    loadCount
  );

  return (
    <RoleDashboard role="ngo" title="NGO Dashboard">

      <div className="mb-8 rounded-2xl bg-green-950 text-white p-6 sm:p-8">

        <p className="text-green-300 text-sm font-semibold">
          NGO WORKSPACE
        </p>

        <h2 className="text-3xl font-bold mt-2">
          Connect surplus food with communities.
        </h2>

        <p className="text-green-100 mt-3">
          Discover nearby food donations and coordinate food distribution.
        </p>

        <div className="mt-5">
          <p className="text-4xl font-bold">
            {availableCount}
          </p>

          <p className="text-green-200 text-sm mt-1">
            Available food donations
          </p>
        </div>

        <Link
          href="/dashboard/ngo/available-food"
          className="inline-block mt-6 bg-white text-green-900 px-6 py-3 rounded-xl font-semibold hover:bg-green-100 transition"
        >
          Discover Available Food →
        </Link>

      </div>

      <h2 className="text-xl font-bold text-green-950 mb-4">
        Quick Actions
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

        <Link
          href="/dashboard/ngo/available-food"
          className="relative bg-white border border-green-100 p-6 rounded-2xl shadow-sm hover:shadow-md hover:border-green-400 transition"
        >

          {availableCount > 0 && (
            <span className="absolute top-5 right-5 bg-green-100 text-green-800 text-sm font-bold px-3 py-1 rounded-full">
              {availableCount} available
            </span>
          )}

          <span className="inline-block bg-green-100 text-green-800 rounded-xl px-4 py-3 font-bold">
            01
          </span>

          <h2 className="text-xl font-bold text-green-950 mt-4">
            Available Food
          </h2>

          <p className="text-gray-500 text-sm mt-2">
            Discover and claim surplus food from nearby donors.
          </p>

          <p className="text-green-700 font-semibold text-sm mt-5">
            Explore donations →
          </p>

        </Link>

        <Link
          href="/dashboard/ngo/my-claims"
          className="bg-white border border-green-100 p-6 rounded-2xl shadow-sm hover:shadow-md hover:border-green-400 transition"
        >

          <span className="inline-block bg-green-100 text-green-800 rounded-xl px-4 py-3 font-bold">
            02
          </span>

          <h2 className="text-xl font-bold text-green-950 mt-4">
            My Claims
          </h2>

          <p className="text-gray-500 text-sm mt-2">
            Track claimed food, delivery progress and completed rescues.
          </p>

          <p className="text-green-700 font-semibold text-sm mt-5">
            Manage claims →
          </p>

        </Link>

        

        <NotificationCard />

      </div>

    </RoleDashboard>
  );
}