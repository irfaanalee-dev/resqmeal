"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import RoleDashboard from "@/components/RoleDashboard";
import useRealtimeUpdates from "@/hooks/useRealtimeUpdates";

export default function AvailablePickups() {
  const router = useRouter();

  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(null);
  const [message, setMessage] = useState("");

  async function loadPickups() {
    const { data, error } = await supabase
      .from("claims")
      .select(`
        *,
        donations!inner (
          food_name,
          food_category,
          quantity_unit,
          packaging_type,
          packaging_fee,
          pickup_address,
          pickup_deadline
        )
      `)
      .eq("status", "claimed")
      .gt("donations.pickup_deadline", new Date().toISOString())
      .order("created_at", { ascending: true });

    if (error) {
      setMessage(error.message);
    } else {
      setPickups(data);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadPickups();
  }, []);

  useRealtimeUpdates(
    "volunteer-available-pickups",
    ["claims", "donations", "deliveries"],
    loadPickups
  );

  async function acceptPickup(claimId) {
    if (!window.confirm("Accept this pickup request?")) {
      return;
    }

    setAccepting(claimId);
    setMessage("");

    const { error } = await supabase.rpc("accept_pickup", {
      p_claim_id: claimId,
    });

    if (error) {
      setMessage(error.message);
      setAccepting(null);
      await loadPickups();
      return;
    }

    router.replace("/dashboard/volunteer/my-deliveries");
  }

  return (
    <RoleDashboard role="volunteer" title="Available Pickups">

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

        <Link
          href="/dashboard/volunteer"
          className="text-green-700 text-sm font-semibold hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <button
          onClick={loadPickups}
          className="bg-white border border-green-200 text-green-800 px-5 py-3 rounded-xl text-sm font-semibold hover:bg-green-50 transition"
        >
          ↻ Refresh
        </button>

      </div>

      <div className="bg-green-950 text-white rounded-2xl p-6 sm:p-8 mb-6">

        <p className="text-xs font-semibold text-green-300 tracking-wider">
          FOOD RESCUE REQUESTS
        </p>

        <h2 className="text-3xl font-bold mt-2">
          Be the link between food and people.
        </h2>

        <p className="text-green-100 text-sm mt-3">
          Accept available pickup requests and help deliver surplus food
          to communities.
        </p>

        {!loading && (
          <div className="mt-5">

            <p className="text-4xl font-bold">
              {pickups.length}
            </p>

            <p className="text-green-200 text-sm mt-1">
              Available pickup requests
            </p>

          </div>
        )}

      </div>

      {message && (
        <p role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl mb-6">
          {message}
        </p>
      )}

      {loading ? (

        <div className="bg-white border border-green-100 rounded-2xl p-10 text-center text-gray-500">
          Loading pickups...
        </div>

      ) : pickups.length === 0 ? (

        !message && (
          <div className="bg-white border border-green-100 rounded-2xl p-12 text-center">

            <h2 className="text-xl font-bold text-green-950">
              No available pickup requests
            </h2>

            <p className="text-gray-500 mt-2">
              New requests will appear here when NGOs claim food donations.
            </p>

          </div>
        )

      ) : (

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {pickups.map((pickup) => (

            <article
              key={pickup.id}
              className="bg-white border border-green-100 rounded-2xl shadow-sm p-5 sm:p-6 space-y-5 min-w-0"
            >

              <div className="flex flex-wrap justify-between items-center gap-2">

                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  pickup.donations.food_category === "veg"
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-700"
                }`}>
                  {pickup.donations.food_category === "veg"
                    ? "Vegetarian"
                    : "Non-Vegetarian"}
                </span>

                <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-3 py-1 rounded-full">
                  Awaiting Volunteer
                </span>

              </div>

              <h2 className="text-2xl font-bold text-green-950 break-words">
                {pickup.donations.food_name}
              </h2>

              <div className="bg-green-50 rounded-xl p-4">

                <p className="text-xs text-gray-500">
                  Pickup Quantity
                </p>

                <p className="text-2xl font-bold text-green-900 mt-1">
                  {pickup.claimed_quantity} {pickup.donations.quantity_unit}
                </p>

              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">

                <div>
                  <p className="text-gray-500">Packaging</p>

                  <p className="font-semibold capitalize mt-1">
                    {pickup.donations.packaging_type}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Packaging Fee</p>

                  <p className="font-semibold mt-1">
                    ₹{pickup.donations.packaging_fee}
                  </p>
                </div>

              </div>

              <div className="border-t border-gray-100 pt-4 text-sm">

                <p className="text-gray-500">Pickup Address</p>

                <p className="font-medium mt-1 break-words">
                  {pickup.donations.pickup_address}
                </p>

              </div>

              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">

                <p className="text-xs font-semibold text-amber-800">
                  PICKUP DEADLINE
                </p>

                <p className="text-sm font-bold text-amber-900 mt-1">
                  {new Date(pickup.donations.pickup_deadline).toLocaleString()}
                </p>

              </div>

              <button
                onClick={() => acceptPickup(pickup.id)}
                disabled={accepting !== null}
                className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-3 rounded-xl transition"
              >
                {accepting === pickup.id
                  ? "Accepting..."
                  : "Accept Pickup →"}
              </button>

            </article>

          ))}

        </div>

      )}

    </RoleDashboard>
  );
}