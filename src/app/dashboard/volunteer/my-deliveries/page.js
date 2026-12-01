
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

  return (
    <RoleDashboard role="volunteer" title="My Deliveries">

      <div className="flex justify-between mb-6">

        <Link
          href="/dashboard/volunteer"
          className="text-green-700"
        >
          Back to Dashboard
        </Link>

        <button
          onClick={loadDeliveries}
          className="bg-green-700 text-white px-4 py-2 rounded"
        >
          Refresh
        </button>

      </div>

      <p className="text-red-600 mb-4">{message}</p>

      {loading ? (
        <p>Loading deliveries...</p>
      ) : deliveries.length === 0 ? (
        <p>No deliveries assigned yet.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">

          {deliveries.map((delivery) => {
            const claim = delivery.claims;
            const donation = claim?.donations;
            const contacts = delivery.contacts;

            return (
              <div
                key={delivery.id}
                className="bg-white p-6 rounded-xl shadow space-y-2"
              >

                <h2 className="text-xl font-bold">
                  {donation?.food_name || "Food Donation"}
                </h2>

                <p>
                  Quantity: {claim?.claimed_quantity} {donation?.quantity_unit}
                </p>

                <p>Packaging: {donation?.packaging_type}</p>

                <p>Pickup Address: {donation?.pickup_address}</p>

                {/* Pickup and NGO Destination Map */}

                {["assigned", "picked_up"].includes(claim?.status) && (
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
                )}

                {/* Navigate to Pickup Location */}

                {claim?.status === "assigned" &&
                  donation?.latitude != null &&
                  donation?.longitude != null && (

                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${donation.latitude},${donation.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block bg-blue-700 text-white p-3 rounded text-center"
                    >
                      Navigate to Pickup Location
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
                      className="block bg-blue-700 text-white p-3 rounded text-center"
                    >
                      Navigate to NGO Destination
                    </a>

                )}

                {/* Donor and NGO Contact Details */}

                {contacts && (
                  <div className="bg-green-50 p-4 rounded space-y-2">

                    <h3 className="font-bold text-green-700">
                      Pickup Contact
                    </h3>

                    <p>Donor: {contacts.donor_name}</p>

                    <p>
                      Phone: {contacts.donor_phone || "Not provided"}
                    </p>

                    <hr />

                    <h3 className="font-bold text-green-700">
                      Delivery Details
                    </h3>

                    <p>NGO: {contacts.ngo_name}</p>

                    <p>
                      Phone: {contacts.ngo_phone || "Not provided"}
                    </p>

                    <p>
                      Delivery Address: {contacts.ngo_address || "Not provided"}
                    </p>

                    {["assigned", "picked_up"].includes(claim?.status) &&
                      (contacts.ngo_latitude == null ||
                       contacts.ngo_longitude == null) && (
                        <p className="text-orange-600 text-sm">
                          NGO map location has not been configured.
                        </p>
                    )}

                  </div>
                )}

                {donation?.pickup_deadline && (
                  <p>
                    Deadline: {new Date(donation.pickup_deadline).toLocaleString()}
                  </p>
                )}

                <p className="font-bold capitalize text-green-700">
                  Status: {claim?.status?.replaceAll("_", " ")}
                </p>

                {delivery.picked_up_at && (
                  <p>
                    Picked Up: {new Date(delivery.picked_up_at).toLocaleString()}
                  </p>
                )}

                {delivery.delivered_at && (
                  <p>
                    Delivered: {new Date(delivery.delivered_at).toLocaleString()}
                  </p>
                )}

                {/* Mark as Picked Up */}

                {claim?.status === "assigned" && (
                  <button
                    disabled={updating !== null}
                    onClick={() => updateDelivery(
                      delivery.id, "mark_picked_up"
                    )}
                    className="w-full bg-green-700 text-white p-3 rounded"
                  >
                    {updating === delivery.id
                      ? "Updating..."
                      : "Mark as Picked Up"}
                  </button>
                )}

                {/* Mark as Delivered */}

                {claim?.status === "picked_up" && (
                  <button
                    disabled={updating !== null}
                    onClick={() => updateDelivery(
                      delivery.id, "mark_delivered"
                    )}
                    className="w-full bg-blue-700 text-white p-3 rounded"
                  >
                    {updating === delivery.id
                      ? "Updating..."
                      : "Mark as Delivered"}
                  </button>
                )}

                {claim?.status === "delivered" && (
                  <p className="text-orange-600 font-bold">
                    Waiting for NGO confirmation.
                  </p>
                )}

                {claim?.status === "confirmed" && (
                  <p className="text-green-700 font-bold">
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
