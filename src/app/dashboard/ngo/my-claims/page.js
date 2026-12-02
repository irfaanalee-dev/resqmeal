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

  const stages = [
    "claimed",
    "assigned",
    "picked_up",
    "delivered",
    "confirmed",
  ];

  const stageLabels = [
    "Claimed",
    "Assigned",
    "Picked Up",
    "Delivered",
    "Confirmed",
  ];

  function statusStyle(status) {
    if (status === "confirmed") {
      return "bg-green-100 text-green-800";
    }

    if (status === "cancelled") {
      return "bg-red-100 text-red-700";
    }

    if (status === "claimed") {
      return "bg-blue-100 text-blue-800";
    }

    return "bg-amber-100 text-amber-800";
  }

  return (
    <RoleDashboard role="ngo" title="My Claims">

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

        <Link
          href="/dashboard/ngo"
          className="text-green-700 text-sm font-semibold hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <button
          onClick={loadClaims}
          className="bg-white border border-green-200 text-green-800 px-5 py-3 rounded-xl text-sm font-semibold hover:bg-green-50 transition"
        >
          ↻ Refresh
        </button>

      </div>

      <div className="bg-green-950 text-white rounded-2xl p-6 sm:p-8 mb-6">

        <p className="text-xs font-semibold text-green-300 tracking-wider">
          CLAIM MANAGEMENT
        </p>

        <h2 className="text-3xl font-bold mt-2">
          Track your food rescues.
        </h2>

        <p className="text-green-100 text-sm mt-3">
          Monitor claimed donations, volunteer pickups and food deliveries.
        </p>

      </div>

      {message && (
        <p role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl mb-6">
          {message}
        </p>
      )}

      {loading ? (

        <div className="bg-white border border-green-100 rounded-2xl p-10 text-center text-gray-500">
          Loading claims...
        </div>

      ) : claims.length === 0 ? (

        !message && (
          <div className="bg-white border border-green-100 rounded-2xl p-12 text-center">

            <h2 className="text-xl font-bold text-green-950">
              No food claimed yet
            </h2>

            <p className="text-gray-500 mt-2">
              Explore available donations to begin your first food rescue.
            </p>

            <Link
              href="/dashboard/ngo/available-food"
              className="inline-block bg-green-700 text-white px-5 py-3 rounded-xl font-semibold mt-5"
            >
              Discover Available Food →
            </Link>

          </div>
        )

      ) : (

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {claims.map((claim) => {

            const donation = claim.donations;

            const delivery = Array.isArray(claim.deliveries)
              ? claim.deliveries[0]
              : claim.deliveries;

            const currentStage = stages.indexOf(claim.status);

            return (

              <article
                key={claim.id}
                className="bg-white border border-green-100 rounded-2xl shadow-sm p-5 sm:p-6 space-y-5 min-w-0"
              >

                <div className="flex flex-wrap justify-between items-center gap-2">

                  {donation?.food_category && (
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                      donation.food_category === "veg"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-700"
                    }`}>
                      {donation.food_category === "veg"
                        ? "Vegetarian"
                        : "Non-Vegetarian"}
                    </span>
                  )}

                  <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                    statusStyle(claim.status)
                  }`}>
                    {claim.status.replaceAll("_", " ")}
                  </span>

                </div>

                <h2 className="text-2xl font-bold text-green-950 break-words">
                  {donation?.food_name || "Food Donation"}
                </h2>

                <div className="bg-green-50 rounded-xl p-4">

                  <p className="text-xs text-gray-500">
                    Claimed Quantity
                  </p>

                  <p className="text-2xl font-bold text-green-900 mt-1">
                    {claim.claimed_quantity} {donation?.quantity_unit}
                  </p>

                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">

                  <div>
                    <p className="text-gray-500">Packaging</p>

                    <p className="font-semibold capitalize mt-1">
                      {donation?.packaging_type || "Unavailable"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Packaging Fee</p>

                    <p className="font-semibold mt-1">
                      {donation?.packaging_fee != null
                        ? `₹${donation.packaging_fee}`
                        : "Unavailable"}
                    </p>
                  </div>

                </div>

                <div className="border-t border-gray-100 pt-4 space-y-4 text-sm">

                  <div>
                    <p className="text-gray-500">Pickup Address</p>

                    <p className="font-medium mt-1 break-words">
                      {donation?.pickup_address || "Unavailable"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Claimed At</p>

                    <p className="font-medium mt-1">
                      {new Date(claim.created_at).toLocaleString()}
                    </p>
                  </div>

                </div>

                <div className="bg-green-50 border border-green-100 rounded-xl p-4 space-y-4">

                  <h3 className="font-bold text-green-950">
                    Delivery Tracking
                  </h3>

                  {currentStage >= 0 && (

                    <div className="grid grid-cols-5 gap-1 py-3">

                      {stageLabels.map((stage, index) => (

                        <div key={stage} className="text-center min-w-0">

                          <div className={`h-2 rounded-full ${
                            index <= currentStage
                              ? "bg-green-600"
                              : "bg-gray-200"
                          }`} />

                          <p className={`text-[10px] sm:text-xs mt-2 ${
                            index <= currentStage
                              ? "text-green-800 font-semibold"
                              : "text-gray-500"
                          }`}>
                            {stage}
                          </p>

                        </div>

                      ))}

                    </div>

                  )}

                  {claim.status === "claimed" && (
                    <p className="text-sm text-gray-600">
                      Waiting for a volunteer to accept the pickup.
                    </p>
                  )}

                  {claim.status === "assigned" && (
                    <p className="text-sm text-gray-600">
                      Volunteer assigned for food collection.
                    </p>
                  )}

                  {claim.status === "picked_up" && (
                    <p className="text-sm text-gray-600">
                      Food has been collected and is awaiting delivery.
                    </p>
                  )}

                  <div className="space-y-2 text-xs text-gray-600">

                    {delivery?.picked_up_at && (
                      <p>
                        Picked Up:{" "}
                        {new Date(delivery.picked_up_at).toLocaleString()}
                      </p>
                    )}

                    {delivery?.delivered_at && (
                      <p>
                        Delivered:{" "}
                        {new Date(delivery.delivered_at).toLocaleString()}
                      </p>
                    )}

                    {delivery?.confirmed_at && (
                      <p>
                        Confirmed:{" "}
                        {new Date(delivery.confirmed_at).toLocaleString()}
                      </p>
                    )}

                  </div>

                  {claim.status === "delivered" && delivery && (

                    <div className="space-y-3">

                      <p className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg p-3">
                        Please confirm only after receiving the food.
                      </p>

                      <button
                        onClick={() => confirmDelivery(delivery.id)}
                        disabled={confirming !== null}
                        className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-3 rounded-xl transition"
                      >
                        {confirming === delivery.id
                          ? "Confirming..."
                          : "Confirm Delivery ✓"}
                      </button>

                    </div>

                  )}

                  {claim.status === "confirmed" && (
                    <p className="bg-green-100 rounded-lg p-3 text-sm font-semibold text-green-800">
                      ✓ Delivery successfully completed.
                    </p>
                  )}

                </div>

              </article>

            );
          })}

        </div>

      )}

    </RoleDashboard>
  );
}