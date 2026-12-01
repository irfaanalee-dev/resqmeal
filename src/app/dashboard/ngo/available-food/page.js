
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import RoleDashboard from "@/components/RoleDashboard";
import dynamic from "next/dynamic";
import useRealtimeUpdates from "@/hooks/useRealtimeUpdates";

const DonationMap = dynamic(
  () => import("@/components/DonationMap"),
  { ssr: false }
);

function calculateDistance(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some(
    (value) => value == null || !Number.isFinite(value)
  )) {
    return null;
  }

  const R = 6371;
  const toRadians = (degree) => degree * Math.PI / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.asin(Math.sqrt(Math.min(1, a)));

  return R * c;
}

export default function AvailableFood() {
  const router = useRouter();

  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(null);
  const [message, setMessage] = useState("");
  const [hasLocation, setHasLocation] = useState(false);

  async function loadDonations() {
    try {
      setMessage("");

      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) return;

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("latitude, longitude")
          .eq("id", user.id)
          .single();

      if (profileError) throw profileError;

      const locationAvailable =
        Number.isFinite(profile.latitude) &&
        Number.isFinite(profile.longitude);

      setHasLocation(locationAvailable);

      const { data, error } = await supabase
        .from("donations")
        .select("*")
        .eq("status", "available")
        .gt("remaining_quantity", 0)
        .gt("pickup_deadline", new Date().toISOString())
        .order("pickup_deadline", { ascending: true });

      if (error) throw error;

      const updatedDonations = data.map((donation) => ({
        ...donation,

        distance: calculateDistance(
          profile.latitude,
          profile.longitude,
          donation.latitude,
          donation.longitude
        ),
      }));

      updatedDonations.sort((a, b) => {
        if (a.distance === null && b.distance === null) {
          return 0;
        }

        if (a.distance === null) return 1;
        if (b.distance === null) return -1;

        return a.distance - b.distance;
      });

      setDonations(updatedDonations);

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
    "ngo-available-food",
    ["donations", "claims", "notifications"],
    loadDonations
  );

  async function claimFood(donation) {
    const confirmed = window.confirm(
      `Claim ${donation.remaining_quantity} ${donation.quantity_unit} of ${donation.food_name}?`
    );

    if (!confirmed) return;

    setClaiming(donation.id);
    setMessage("");

    const { error } = await supabase.rpc("claim_donation", {
      p_donation_id: donation.id,
    });

    if (error) {
      await loadDonations();
      setMessage(error.message);
      setClaiming(null);
      return;
    }

    router.replace("/dashboard/ngo/my-claims");
  }

  return (
    <RoleDashboard role="ngo" title="Available Food">

      <div className="flex justify-between mb-6">

        <Link href="/dashboard/ngo" className="text-green-700">
          Back to Dashboard
        </Link>

        <button
          onClick={loadDonations}
          className="bg-green-700 text-white px-4 py-2 rounded"
        >
          Refresh
        </button>

      </div>

      <p className="text-red-600 mb-4">{message}</p>

      {!loading && !hasLocation && !message && (
        <p className="text-orange-600 mb-4">
          NGO location is not available.
          Donations are sorted by pickup deadline.
        </p>
      )}

      {!loading && donations.length > 0 && (
        <div className="mb-6">
          <DonationMap donations={donations} />
        </div>
      )}

      {!loading && hasLocation && donations.length > 0 && (
        <p className="text-green-700 font-semibold mb-4">
          Sorted by nearest pickup location
        </p>
      )}

      {loading ? (
        <p>Loading donations...</p>
      ) : donations.length === 0 ? (
        !message && <p>No available food donations.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">

          {donations.map((donation) => (
            <div
              key={donation.id}
              className="bg-white p-6 rounded-xl shadow space-y-2"
            >

              <h2 className="text-xl font-bold">
                {donation.food_name}
              </h2>

              <p className="font-semibold text-blue-700">
                {donation.distance !== null
                  ? `Distance: ${donation.distance.toFixed(2)} km (straight-line)`
                  : "Distance: Not available"}
              </p>

              <p>{donation.description}</p>

              <p>
                Category: {donation.food_category.replaceAll("_", " ")}
              </p>

              <p>
                Available: {donation.remaining_quantity} {donation.quantity_unit}
              </p>

              <p>Packaging: {donation.packaging_type}</p>

              <p>Packaging Fee: ₹{donation.packaging_fee}</p>

              <p>Storage: {donation.storage_details || "Not specified"}</p>

              <p>Allergens: {donation.allergens || "Not specified"}</p>

              <p>Pickup Address: {donation.pickup_address}</p>

              <p>
                Prepared At: {new Date(donation.prepared_at).toLocaleString()}
              </p>

              <p>
                Deadline: {new Date(donation.pickup_deadline).toLocaleString()}
              </p>

              <p className="text-green-700 text-sm">
                Food safety declared by donor
              </p>

              <button
                onClick={() => claimFood(donation)}
                disabled={claiming !== null}
                className="w-full bg-green-700 text-white p-3 rounded mt-3"
              >

                {claiming === donation.id
                  ? "Claiming..."
                  : "Claim Food"}

              </button>

            </div>
          ))}

        </div>
      )}

    </RoleDashboard>
  );
}
