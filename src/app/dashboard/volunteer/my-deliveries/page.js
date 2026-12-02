"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import RoleDashboard from "@/components/RoleDashboard";
import dynamic from "next/dynamic";
import useRealtimeUpdates from "@/hooks/useRealtimeUpdates";

const DonationMap = dynamic(
  () => import("@/components/DonationMap"),
  { ssr: false }
);

export default function MyDeliveries() {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [message, setMessage] = useState("");

  async function loadDeliveries() {
    setMessage("");

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) return;

      const { data, error } = await supabase
        .from("deliveries")
        .select(`
          *,
          claims (
            status,
            claimed_quantity,
            donations (
              id,
              food_name,
              quantity_unit,
              packaging_type,
              pickup_address,
              pickup_deadline,
              latitude,
              longitude
            )
          )
        `)
        .eq("volunteer_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const updatedDeliveries = await Promise.all(
        data.map(async (delivery) => {

          if (!["assigned", "picked_up", "delivered"]
              .includes(delivery.claims?.status)) {
            return {
              ...delivery,
              contacts: null,
            };
          }

          const { data: contacts, error } = await supabase.rpc(
            "get_delivery_contacts",
            {
              p_delivery_id: delivery.id,
            }
          );

          if (error) {
            setMessage(
              "Unable to load delivery contact details: " + error.message
            );

            return {
              ...delivery,
              contacts: null,
            };
          }

          return {
            ...delivery,
            contacts: contacts?.[0] || null,
          };
        })
      );

      setDeliveries(updatedDeliveries);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDeliveries();
  }, []);

  useRealtimeUpdates(
    "volunteer-my-deliveries",
    ["claims", "deliveries", "notifications"],
    loadDeliveries
  );

  async function updateDelivery(deliveryId, action) {
    const question = action === "mark_picked_up"
      ? "Confirm that you collected the food?"
      : "Confirm that you delivered the food?";

    if (!window.confirm(question)) return;

    setUpdating(deliveryId);
    setMessage("");

    try {
      const { error } = await supabase.rpc(action, {
        p_delivery_id: deliveryId,
      });

      if (error) throw error;

      await loadDeliveries();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setUpdating(null);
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

    if (status === "assigned") {
      return "bg-blue-100 text-blue-800";
    }

    return "bg-amber-100 text-amber-800";
  }

  return (
    <RoleDashboard role="volunteer" title="My Deliveries">

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

        <Link
          href="/dashboard/volunteer"
          className="text-green-700 text-sm font-semibold hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <button
          onClick={loadDeliveries}
          className="bg-white border border-green-200 text-green-800 px-5 py-3 rounded-xl text-sm font-semibold hover:bg-green-50 transition"
        >
          ↻ Refresh
        </button>

      </div>

      <div className="bg-green-950 text-white rounded-2xl p-6 sm:p-8 mb-6">

        <p className="text-xs font-semibold text-green-300 tracking-wider">
          DELIVERY MANAGEMENT
        </p>

        <h2 className="text-3xl font-bold mt-2">
          Deliver food. Make a difference.
        </h2>

        <p className="text-green-100 text-sm mt-3">
          Manage your assigned pickups, navigate to destinations
          and update delivery progress.
        </p>

      </div>

      {message && (
        <p role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl mb-6">
          {message}
        </p>
      )}

      {loading ? (

        <div className="bg-white border border-green-100 rounded-2xl p-10 text-center text-gray-500">
          Loading deliveries...
        </div>

      ) : deliveries.length === 0 ? (

        !message && (
          <div className="bg-white border border-green-100 rounded-2xl p-12 text-center">

            <h2 className="text-xl font-bold text-green-950">
              No deliveries assigned yet
            </h2>

            <p className="text-gray-500 mt-2">
              Accept a pickup request to begin your first food rescue.
            </p>

            <Link
              href="/dashboard/volunteer/available-pickups"
              className="inline-block bg-green-700 text-white px-5 py-3 rounded-xl font-semibold mt-5"
            >
              Find Available Pickups →
            </Link>

          </div>
        )

      ) : (

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {deliveries.map((delivery) => {
            const claim = delivery.claims;
            const donation = claim?.donations;
            const contacts = delivery.contacts;
            const currentStage = stages.indexOf(claim?.status);

            return (

              <article
                key={delivery.id}
                className="bg-white border border-green-100 rounded-2xl shadow-sm p-5 sm:p-6 space-y-5 min-w-0"
              >

                <div className="flex flex-wrap justify-between items-start gap-3">

                  <h2 className="text-2xl font-bold text-green-950 break-words">
                    {donation?.food_name || "Food Donation"}
                  </h2>

                  <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                    statusStyle(claim?.status)
                  }`}>
                    {claim?.status?.replaceAll("_", " ") || "Unknown"}
                  </span>

                </div>

                <div className="grid grid-cols-2 gap-3">

                  <div className="bg-green-50 rounded-xl p-4">

                    <p className="text-xs text-gray-500">
                      Delivery Quantity
                    </p>

                    <p className="text-xl font-bold text-green-900 mt-1">
                      {claim?.claimed_quantity} {donation?.quantity_unit}
                    </p>

                  </div>

                  <div className="bg-gray-50 rounded-xl p-4">

                    <p className="text-xs text-gray-500">
                      Packaging
                    </p>

                    <p className="text-xl font-bold text-gray-800 capitalize mt-1">
                      {donation?.packaging_type || "Unavailable"}
                    </p>

                  </div>

                </div>

                {/* Delivery Progress */}

                {currentStage >= 0 && (

                  <div className="bg-green-50 border border-green-100 rounded-xl p-4">

                    <h3 className="font-bold text-green-950 mb-4">
                      Delivery Progress
                    </h3>

                    <div className="grid grid-cols-5 gap-1">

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

                  </div>

                )}

                <div className="text-sm">

                  <p className="text-gray-500">
                    Pickup Address
                  </p>

                  <p className="font-medium mt-1 break-words">
                    {donation?.pickup_address || "Unavailable"}
                  </p>

                </div>

                {donation?.pickup_deadline && (

                  <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">

                    <p className="text-xs font-semibold text-amber-800">
                      PICKUP DEADLINE
                    </p>

                    <p className="text-sm font-bold text-amber-900 mt-1">
                      {new Date(donation.pickup_deadline).toLocaleString()}
                    </p>

                  </div>

                )}

                {/* Pickup and NGO Destination Map */}

                {["assigned", "picked_up"].includes(claim?.status) && (

                  <section className="border border-green-100 rounded-xl p-3 space-y-3">

                    <h3 className="font-bold text-green-950">
                      Pickup & Delivery Locations
                    </h3>

                    <p className="text-xs text-gray-500">
                      View the donor pickup point and NGO destination.
                    </p>

                    <DonationMap
                      donations={donation ? [
                        {
                          ...donation,
                          remaining_quantity: claim.claimed_quantity
                        }
                      ] : []}
                      destination={{
                        name: contacts?.ngo_name,
                        address: contacts?.ngo_address,
                        latitude: contacts?.ngo_latitude,
                        longitude: contacts?.ngo_longitude
                      }}
                    />

                  </section>

                )}

                {/* Navigate to Pickup Location */}

                {claim?.status === "assigned" &&
                  donation?.latitude != null &&
                  donation?.longitude != null && (

                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${donation.latitude},${donation.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block bg-blue-50 border border-blue-200 text-blue-800 font-semibold text-sm p-4 rounded-xl text-center hover:bg-blue-100 transition"
                    >
                      Navigate to Pickup Location ↗
                    </a>

                )}

                {/* Navigate to NGO Destination */}

                {claim?.status === "picked_up" &&
                  contacts?.ngo_latitude != null &&
                  contacts?.ngo_longitude != null && (

                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${contacts.ngo_latitude},${contacts.ngo_longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block bg-blue-50 border border-blue-200 text-blue-800 font-semibold text-sm p-4 rounded-xl text-center hover:bg-blue-100 transition"
                    >
                      Navigate to NGO Destination ↗
                    </a>

                )}

                {/* Donor and NGO Contact Details */}

                {contacts && (

                  <div className="space-y-3">

                    <div className="bg-green-50 border border-green-100 rounded-xl p-4 space-y-3">

                      <h3 className="font-bold text-green-950">
                        Pickup Contact
                      </h3>

                      <div>
                        <p className="text-xs text-gray-500">Donor</p>

                        <p className="font-semibold mt-1">
                          {contacts.donor_name}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Phone Number</p>

                        <p className="font-medium mt-1">
                          {contacts.donor_phone || "Not provided"}
                        </p>
                      </div>

                    </div>

                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-3">

                      <h3 className="font-bold text-blue-950">
                        NGO Delivery Details
                      </h3>

                      <div>
                        <p className="text-xs text-gray-500">NGO</p>

                        <p className="font-semibold mt-1">
                          {contacts.ngo_name}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Phone Number</p>

                        <p className="font-medium mt-1">
                          {contacts.ngo_phone || "Not provided"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Delivery Address</p>

                        <p className="font-medium mt-1 break-words">
                          {contacts.ngo_address || "Not provided"}
                        </p>
                      </div>

                      {["assigned", "picked_up"].includes(claim?.status) &&
                        (contacts.ngo_latitude == null ||
                         contacts.ngo_longitude == null) && (

                          <p className="bg-amber-50 text-amber-800 text-xs rounded-lg p-3">
                            NGO map location has not been configured.
                          </p>

                      )}

                    </div>

                  </div>

                )}

                {/* Delivery Timestamps */}

                <div className="space-y-2 text-xs text-gray-600">

                  {delivery.picked_up_at && (
                    <p>
                      Picked Up:{" "}
                      {new Date(delivery.picked_up_at).toLocaleString()}
                    </p>
                  )}

                  {delivery.delivered_at && (
                    <p>
                      Delivered:{" "}
                      {new Date(delivery.delivered_at).toLocaleString()}
                    </p>
                  )}

                  {delivery.confirmed_at && (
                    <p>
                      Confirmed:{" "}
                      {new Date(delivery.confirmed_at).toLocaleString()}
                    </p>
                  )}

                </div>

                {/* Mark as Picked Up */}

                {claim?.status === "assigned" && (

                  <button
                    disabled={updating !== null}
                    onClick={() => updateDelivery(
                      delivery.id, "mark_picked_up"
                    )}
                    className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-4 rounded-xl transition"
                  >
                    {updating === delivery.id
                      ? "Updating..."
                      : "Mark as Picked Up →"}
                  </button>

                )}

                {/* Mark as Delivered */}

                {claim?.status === "picked_up" && (

                  <button
                    disabled={updating !== null}
                    onClick={() => updateDelivery(
                      delivery.id, "mark_delivered"
                    )}
                    className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold py-4 rounded-xl transition"
                  >
                    {updating === delivery.id
                      ? "Updating..."
                      : "Mark as Delivered ✓"}
                  </button>

                )}

                {claim?.status === "delivered" && (

                  <p className="bg-amber-50 border border-amber-200 text-amber-800 font-semibold text-sm rounded-xl p-4">
                    Waiting for NGO confirmation.
                  </p>

                )}

                {claim?.status === "confirmed" && (

                  <p className="bg-green-100 text-green-800 font-semibold text-sm rounded-xl p-4">
                    ✓ Delivery successfully completed.
                  </p>

                )}

              </article>

            );
          })}

        </div>

      )}

    </RoleDashboard>
  );
}