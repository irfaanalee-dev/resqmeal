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

      <div className="flex justify-between mb-6">

        <Link href="/dashboard/volunteer" className="text-green-700">
          Back to Dashboard
        </Link>

        <button onClick={loadPickups}
          className="bg-green-700 text-white px-4 py-2 rounded">
          Refresh
        </button>

      </div>

      <p className="text-red-600 mb-4">{message}</p>

      {loading ? (
        <p>Loading pickups...</p>
      ) : pickups.length === 0 ? (
        <p>No available pickup requests.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">

          {pickups.map((pickup) => (
            <div key={pickup.id}
              className="bg-white p-6 rounded-xl shadow space-y-2">

              <h2 className="text-xl font-bold">
                {pickup.donations.food_name}
              </h2>

              <p>
                Category: {pickup.donations.food_category.replaceAll("_", " ")}
              </p>

              <p>
                Quantity: {pickup.claimed_quantity} {pickup.donations.quantity_unit}
              </p>

              <p>Packaging: {pickup.donations.packaging_type}</p>

              <p>Packaging Fee: ₹{pickup.donations.packaging_fee}</p>

              <p>Pickup Address: {pickup.donations.pickup_address}</p>

              <p>
                Deadline: {new Date(pickup.donations.pickup_deadline).toLocaleString()}
              </p>

              <button
                onClick={() => acceptPickup(pickup.id)}
                disabled={accepting !== null}
                className="w-full bg-green-700 text-white p-3 rounded">

                {accepting === pickup.id
                  ? "Accepting..."
                  : "Accept Pickup"}

              </button>

            </div>
          ))}

        </div>
      )}

    </RoleDashboard>
  );
}