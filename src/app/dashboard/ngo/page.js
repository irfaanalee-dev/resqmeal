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

      <div className="grid md:grid-cols-3 gap-4">

        <Link href="/dashboard/ngo/available-food"
          className="relative bg-white p-6 rounded-xl shadow hover:bg-green-100">

          {availableCount > 0 && (
            <span className="absolute top-3 right-3 bg-red-600 text-white text-sm px-2 py-1 rounded-full">
              {availableCount}
            </span>
          )}

          <h2 className="text-xl font-bold">Available Food</h2>
          <p>Discover and claim surplus food.</p>

        </Link>

        <Link href="/dashboard/ngo/my-claims"
          className="bg-white p-6 rounded-xl shadow hover:bg-green-100">

          <h2 className="text-xl font-bold">My Claims</h2>
          <p>Track claimed food and deliveries.</p>

        </Link>

        <Link
          href="/dashboard/impact"
          className="block bg-white p-6 rounded-xl shadow"
        >
          <h2 className="text-xl font-bold text-green-700">
            Impact Dashboard
          </h2>

          <p className="text-gray-600 mt-2">
            View food rescue statistics and community impact.
          </p>
        </Link>

        <NotificationCard />

      </div>

    </RoleDashboard>
  );
}