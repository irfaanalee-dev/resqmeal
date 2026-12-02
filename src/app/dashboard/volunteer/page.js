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

      <div className="mb-8 rounded-2xl bg-green-950 text-white p-6 sm:p-8">

        <p className="text-green-300 text-sm font-semibold">
          VOLUNTEER WORKSPACE
        </p>

        <h2 className="text-3xl font-bold mt-2">
          Every delivery makes a difference.
        </h2>

        <p className="text-green-100 mt-3">
          Connect food donors with NGOs through timely food collection and delivery.
        </p>

        <div className="mt-5">

          <p className="text-4xl font-bold">
            {pickupCount}
          </p>

          <p className="text-green-200 text-sm mt-1">
            Available pickup requests
          </p>

        </div>

        <Link
          href="/dashboard/volunteer/available-pickups"
          className="inline-block mt-6 bg-white text-green-900 px-6 py-3 rounded-xl font-semibold hover:bg-green-100 transition"
        >
          Find Pickup Requests →
        </Link>

      </div>

      <h2 className="text-xl font-bold text-green-950 mb-4">
        Quick Actions
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

        <Link
          href="/dashboard/volunteer/available-pickups"
          className="relative bg-white border border-green-100 p-6 rounded-2xl shadow-sm hover:shadow-md hover:border-green-400 transition"
        >

          {pickupCount > 0 && (
            <span className="absolute top-5 right-5 bg-green-100 text-green-800 text-sm font-bold px-3 py-1 rounded-full">
              {pickupCount} available
            </span>
          )}

          <span className="inline-block bg-green-100 text-green-800 rounded-xl px-4 py-3 font-bold">
            01
          </span>

          <h2 className="text-xl font-bold text-green-950 mt-4">
            Available Pickups
          </h2>

          <p className="text-gray-500 text-sm mt-2">
            Find and accept food pickup requests from donors.
          </p>

          <p className="text-green-700 font-semibold text-sm mt-5">
            Explore pickups →
          </p>

        </Link>

        <Link
          href="/dashboard/volunteer/my-deliveries"
          className="bg-white border border-green-100 p-6 rounded-2xl shadow-sm hover:shadow-md hover:border-green-400 transition"
        >

          <span className="inline-block bg-green-100 text-green-800 rounded-xl px-4 py-3 font-bold">
            02
          </span>

          <h2 className="text-xl font-bold text-green-950 mt-4">
            My Deliveries
          </h2>

          <p className="text-gray-500 text-sm mt-2">
            Manage food collection, navigation and delivery progress.
          </p>

          <p className="text-green-700 font-semibold text-sm mt-5">
            Manage deliveries →
          </p>

        </Link>

        

        <NotificationCard />

      </div>

    </RoleDashboard>
  );
}