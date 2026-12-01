"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import RoleDashboard from "@/components/RoleDashboard";
import NotificationCard from "@/components/NotificationCard";
import useRealtimeUpdates from "@/hooks/useRealtimeUpdates";

export default function VolunteerDashboard() {

  const [pickupCount, setPickupCount] = useState(0);

  async function loadCount() {
    const { count, error } = await supabase
      .from("claims")
      .select("id, donations!inner(id)", {
        count: "exact",
        head: true
      })
      .eq("status", "claimed")
      .gt("donations.pickup_deadline", new Date().toISOString());

    if (!error) {
      setPickupCount(count || 0);
    } else {
      console.error(error.message);
    }
  }

  useEffect(() => {
    loadCount();
  }, []);

  useRealtimeUpdates(
    "volunteer-dashboard-count",
    ["claims", "donations", "deliveries"],
    loadCount
  );

  return (
    <RoleDashboard role="volunteer" title="Volunteer Dashboard">

      <div className="grid md:grid-cols-3 gap-4">

        <Link href="/dashboard/volunteer/available-pickups"
          className="relative bg-white p-6 rounded-xl shadow hover:bg-green-100">

          {pickupCount > 0 && (
            <span className="absolute top-3 right-3 bg-red-600 text-white text-sm px-2 py-1 rounded-full">
              {pickupCount}
            </span>
          )}

          <h2 className="text-xl font-bold">Available Pickups</h2>
          <p>Find and accept food pickup requests.</p>

        </Link>

        <Link href="/dashboard/volunteer/my-deliveries"
          className="bg-white p-6 rounded-xl shadow hover:bg-green-100">

          <h2 className="text-xl font-bold">My Deliveries</h2>
          <p>Manage food collection and delivery.</p>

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