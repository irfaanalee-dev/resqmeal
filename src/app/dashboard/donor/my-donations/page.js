"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import RoleDashboard from "@/components/RoleDashboard";
import useRealtimeUpdates from "@/hooks/useRealtimeUpdates";

export default function MyDonations() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadDonations() {
    try {
      setMessage("");

      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) return;

      const { data, error } = await supabase
        .from("donations")
        .select(`
          *,
          claims (
            id,
            claimed_quantity,
            status,
            created_at,
            deliveries (
              picked_up_at,
              delivered_at,
              confirmed_at
            )
          )
        `)
        .eq("donor_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setDonations(data);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDonations();
  }, []);

  useRealtimeUpdates(
    "donor-my-donations",
    ["donations", "claims", "deliveries", "notifications"],
    loadDonations
  );

  function getStatus(donation) {
    if (
      donation.status === "available" &&
      new Date(donation.pickup_deadline) <= new Date()
    ) {
      return "expired";
    }

    return donation.status;
  }

  function statusStyle(status) {
    if (status === "available" || status === "confirmed") {
      return "bg-green-100 text-green-800";
    }

    if (status === "expired" || status === "cancelled") {
      return "bg-red-100 text-red-700";
    }

    if (status === "fully_claimed" || status === "claimed") {
      return "bg-blue-100 text-blue-800";
    }

    return "bg-amber-100 text-amber-800";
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

  return (
    <RoleDashboard role="donor" title="My Donations">

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

        <Link
          href="/dashboard/donor"
          className="text-green-700 text-sm font-semibold hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <Link
          href="/dashboard/donor/post-food"
          className="bg-green-700 hover:bg-green-800 text-white px-5 py-3 rounded-xl font-semibold text-sm transition"
        >
          + Post Food
        </Link>

      </div>

      {message && (
        <p role="alert" className="bg-red-50 text-red-700 rounded-xl p-4 mb-6">
          {message}
        </p>
      )}

      {loading ? (

        <div className="bg-white rounded-2xl border border-green-100 p-10 text-center text-gray-500">
          Loading donations...
        </div>

      ) : donations.length === 0 && !message ? (

        <div className="bg-white rounded-2xl border border-green-100 p-12 text-center">

          <h2 className="text-xl font-bold text-green-950">
            No donations yet
          </h2>

          <p className="text-gray-500 mt-2">
            Start your first food donation and make a difference.
          </p>

          <Link
            href="/dashboard/donor/post-food"
            className="inline-block bg-green-700 text-white px-5 py-3 rounded-xl mt-5 font-semibold"
          >
            Create First Donation
          </Link>

        </div>

      ) : (

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {donations.map((donation) => (

            <article
              key={donation.id}
              className="bg-white border border-green-100 rounded-2xl shadow-sm p-5 sm:p-6 space-y-5 min-w-0"
            >

              <div className="flex flex-wrap justify-between items-start gap-3">

                <div className="min-w-0">

                  <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full ${
                    donation.food_category === "veg"
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-700"
                  }`}>
                    {donation.food_category === "veg"
                      ? "Vegetarian"
                      : "Non-Vegetarian"}
                  </span>

                  <h2 className="text-2xl font-bold text-green-950 mt-3 break-words">
                    {donation.food_name}
                  </h2>

                </div>

                <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                  statusStyle(getStatus(donation))
                }`}>
                  {getStatus(donation).replaceAll("_", " ")}
                </span>

              </div>

              <div className="grid grid-cols-2 gap-3">

                <div className="bg-green-50 rounded-xl p-4">

                  <p className="text-xs text-gray-500">
                    Total Quantity
                  </p>

                  <p className="text-xl font-bold text-green-900 mt-1">
                    {donation.quantity} {donation.quantity_unit}
                  </p>

                </div>

                <div className="bg-gray-50 rounded-xl p-4">

                  <p className="text-xs text-gray-500">
                    Remaining Quantity
                  </p>

                  <p className="text-xl font-bold text-gray-800 mt-1">
                    {donation.remaining_quantity} {donation.quantity_unit}
                  </p>

                </div>

              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">

                <div>
                  <p className="text-gray-500">Packaging</p>

                  <p className="font-semibold capitalize mt-1">
                    {donation.packaging_type}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Packaging Fee</p>

                  <p className="font-semibold mt-1">
                    ₹{donation.packaging_fee}
                  </p>
                </div>

              </div>

              <div className="border-t border-gray-100 pt-4 space-y-4 text-sm">

                <div>
                  <p className="text-gray-500">
                    Pickup Address
                  </p>

                  <p className="font-medium mt-1 break-words">
                    {donation.pickup_address}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">
                    Pickup Deadline
                  </p>

                  <p className="font-medium mt-1">
                    {new Date(donation.pickup_deadline).toLocaleString()}
                  </p>
                </div>

              </div>

              {donation.claims?.map((claim) => {

                const delivery = Array.isArray(claim.deliveries)
                  ? claim.deliveries[0]
                  : claim.deliveries;

                const currentStage = stages.indexOf(claim.status);

                return (

                  <div
                    key={claim.id}
                    className="bg-green-50 border border-green-100 rounded-xl p-4 space-y-4"
                  >

                    <div className="flex flex-wrap justify-between items-center gap-2">

                      <h3 className="font-bold text-green-950">
                        Delivery Tracking
                      </h3>

                      <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                        statusStyle(claim.status)
                      }`}>
                        {claim.status.replaceAll("_", " ")}
                      </span>

                    </div>

                    <p className="text-sm text-gray-600">
                      Claimed Quantity:{" "}
                      <strong className="text-gray-900">
                        {claim.claimed_quantity} {donation.quantity_unit}
                      </strong>
                    </p>

                    {/* Delivery Progress */}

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
                        Waiting for a volunteer.
                      </p>
                    )}

                    {claim.status === "assigned" && (
                      <p className="text-sm text-gray-600">
                        Volunteer assigned for pickup.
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

                    {claim.status === "confirmed" && (
                      <p className="bg-green-100 rounded-lg p-3 text-sm font-semibold text-green-800">
                        ✓ Food successfully received by NGO.
                      </p>
                    )}

                  </div>

                );
              })}

            </article>

          ))}

        </div>

      )}

    </RoleDashboard>
  );
}