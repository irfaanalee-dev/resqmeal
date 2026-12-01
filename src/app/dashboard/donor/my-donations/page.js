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

  return (
    <RoleDashboard role="donor" title="My Donations">

      <div className="flex justify-between mb-6">

        <Link href="/dashboard/donor" className="text-green-700">
          Back to Dashboard
        </Link>

        <Link href="/dashboard/donor/post-food"
          className="bg-green-700 text-white px-4 py-2 rounded">
          + Post Food
        </Link>

      </div>

      <p className="text-red-600">{message}</p>

      {loading ? (
        <p>Loading donations...</p>
      ) : donations.length === 0 && !message ? (
        <p>No donations posted yet.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">

          {donations.map((donation) => (
            <div key={donation.id}
              className="bg-white p-6 rounded-xl shadow space-y-2">

              <h2 className="text-xl font-bold">
                {donation.food_name}
              </h2>

              <p>Category: {donation.food_category.replaceAll("_", " ")}</p>

              <p>
                Total Quantity: {donation.quantity} {donation.quantity_unit}
              </p>

              <p>
                Remaining: {donation.remaining_quantity} {donation.quantity_unit}
              </p>

              <p>Packaging: {donation.packaging_type}</p>

              <p>Packaging Fee: ₹{donation.packaging_fee}</p>

              <p>Pickup Address: {donation.pickup_address}</p>

              <p>
                Deadline: {new Date(donation.pickup_deadline).toLocaleString()}
              </p>

              <p className="font-bold capitalize text-green-700">
                Status: {getStatus(donation).replaceAll("_", " ")}
              </p>
              {donation.claims?.map((claim) => {
                const delivery = Array.isArray(claim.deliveries)
                  ? claim.deliveries[0]
                  : claim.deliveries;

                return (
                  <div key={claim.id}
                    className="bg-green-50 p-4 rounded mt-3 space-y-2">

                    <h3 className="font-bold">Delivery Tracking</h3>

                    <p>
                      Claimed Quantity: {claim.claimed_quantity}
                      {" "}{donation.quantity_unit}
                    </p>

                    <p className="capitalize font-bold text-green-700">
                      Delivery Status: {claim.status.replaceAll("_", " ")}
                    </p>

                    {claim.status === "claimed" && (
                      <p>Waiting for a volunteer.</p>
                    )}

                    {claim.status === "assigned" && (
                      <p>Volunteer assigned for pickup.</p>
                    )}

                    {delivery?.picked_up_at && (
                      <p>
                        Picked Up: {
                          new Date(delivery.picked_up_at).toLocaleString()
                        }
                      </p>
                    )}

                    {delivery?.delivered_at && (
                      <p>
                        Delivered: {
                          new Date(delivery.delivered_at).toLocaleString()
                        }
                      </p>
                    )}

                    {delivery?.confirmed_at && (
                      <p>
                        Confirmed: {
                          new Date(delivery.confirmed_at).toLocaleString()
                        }
                      </p>
                    )}

                    {claim.status === "confirmed" && (
                      <p className="font-bold text-green-700">
                        Food successfully received by NGO.
                      </p>
                    )}

                  </div>
                );
              })}

            </div>
          ))}

        </div>
      )}

    </RoleDashboard>
  );
}