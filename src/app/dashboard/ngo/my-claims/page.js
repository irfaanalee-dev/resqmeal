
"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import RoleDashboard from "@/components/RoleDashboard";
import useRealtimeUpdates from "@/hooks/useRealtimeUpdates";

export default function MyClaims() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(null);
  const [message, setMessage] = useState("");

  const requestId = useRef(0);

  async function loadClaims() {
    const currentRequest = ++requestId.current;

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) return;

      const { data, error } = await supabase
        .from("claims")
        .select(`
          *,
          donations (
            food_name,
            food_category,
            quantity_unit,
            pickup_address,
            pickup_deadline,
            packaging_type,
            packaging_fee
          ),
          deliveries (
            id,
            picked_up_at,
            delivered_at,
            confirmed_at
          )
        `)
        .eq("ngo_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (currentRequest === requestId.current) {
        setClaims(data || []);
        setMessage("");
      }

    } catch (error) {
      if (currentRequest === requestId.current) {
        setMessage(error.message);
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    loadClaims();
  }, []);

  useRealtimeUpdates(
    "ngo-my-claims",
    ["claims", "deliveries", "donations", "notifications"],
    loadClaims
  );

  async function confirmDelivery(deliveryId) {
    if (!window.confirm("Confirm that you received the food?")) {
      return;
    }

    setConfirming(deliveryId);
    setMessage("");

    try {
      const { error } = await supabase.rpc(
        "confirm_delivery",
        {
          p_delivery_id: deliveryId,
        }
      );

      if (error) throw error;

      await loadClaims();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setConfirming(null);
    }
  }

  return (
    <RoleDashboard role="ngo" title="My Claims">

      <div className="flex justify-between mb-6">

        <Link
          href="/dashboard/ngo"
          className="text-green-700"
        >
          Back to Dashboard
        </Link>

        <button
          onClick={loadClaims}
          className="bg-green-700 text-white px-4 py-2 rounded"
        >
          Refresh
        </button>

      </div>

      <p className="text-red-600 mb-4">{message}</p>

      {loading ? (
        <p>Loading claims...</p>
      ) : claims.length === 0 ? (
        <p>No food claimed yet.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">

          {claims.map((claim) => {
            const donation = claim.donations;

            const delivery = Array.isArray(claim.deliveries)
              ? claim.deliveries[0]
              : claim.deliveries;

            return (
              <div
                key={claim.id}
                className="bg-white p-6 rounded-xl shadow space-y-2"
              >

                <h2 className="text-xl font-bold">
                  {donation?.food_name || "Food Donation"}
                </h2>

                <p>
                  Claimed Quantity: {claim.claimed_quantity} {donation?.quantity_unit}
                </p>

                <p>Packaging: {donation?.packaging_type}</p>

                <p>Packaging Fee: ₹{donation?.packaging_fee}</p>

                <p>Pickup Address: {donation?.pickup_address}</p>

                <p>
                  Claimed At: {new Date(claim.created_at).toLocaleString()}
                </p>

                <p className="font-bold capitalize text-green-700">
                  Status: {claim.status.replaceAll("_", " ")}
                </p>

                {claim.status === "claimed" && (
                  <p>Waiting for a volunteer.</p>
                )}

                {claim.status === "assigned" && (
                  <p>Volunteer assigned.</p>
                )}

                {delivery?.picked_up_at && (
                  <p>
                    Picked Up: {new Date(delivery.picked_up_at).toLocaleString()}
                  </p>
                )}

                {delivery?.delivered_at && (
                  <p>
                    Delivered: {new Date(delivery.delivered_at).toLocaleString()}
                  </p>
                )}

                {claim.status === "delivered" && delivery && (
                  <button
                    onClick={() => confirmDelivery(delivery.id)}
                    disabled={confirming !== null}
                    className="w-full bg-green-700 text-white p-3 rounded"
                  >
                    {confirming === delivery.id
                      ? "Confirming..."
                      : "Confirm Delivery"}
                  </button>
                )}

                {claim.status === "confirmed" && (
                  <p className="font-bold text-green-700">
                    Delivery successfully completed.
                  </p>
                )}

              </div>
            );
          })}

        </div>
      )}

    </RoleDashboard>
  );
}
