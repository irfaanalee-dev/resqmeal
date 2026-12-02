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

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

        <Link
          href="/dashboard/ngo"
          className="text-green-700 text-sm font-semibold hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <button
          onClick={loadDonations}
          className="bg-white border border-green-200 text-green-800 px-5 py-3 rounded-xl text-sm font-semibold hover:bg-green-50 transition"
        >
          ↻ Refresh
        </button>

      </div>

      <div className="bg-green-950 text-white rounded-2xl p-6 sm:p-8 mb-6">

        <p className="text-xs font-semibold text-green-300 tracking-wider">
          FOOD DISCOVERY
        </p>

        <h2 className="text-3xl font-bold mt-2">
          Discover available food donations.
        </h2>

        <p className="text-green-100 text-sm mt-3">
          Find surplus food and claim donations for your community.
        </p>

        {!loading && (
          <div className="mt-5">
            <p className="text-4xl font-bold">
              {donations.length}
            </p>

            <p className="text-green-200 text-sm mt-1">
              Available donations
            </p>
          </div>
        )}

      </div>

      {message && (
        <p role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl mb-6">
          {message}
        </p>
      )}

      {!loading && !hasLocation && !message && (
        <p className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl mb-6 text-sm">
          NGO location is not available.
          Donations are sorted by pickup deadline.
        </p>
      )}

      {!loading && donations.length > 0 && (

        <section className="bg-white border border-green-100 rounded-2xl p-4 sm:p-6 shadow-sm mb-6">

          <h2 className="text-xl font-bold text-green-950">
            Donation Locations
          </h2>

          <p className="text-gray-500 text-sm mt-1 mb-4">
            Explore available food pickup locations on the map.
          </p>

          <DonationMap donations={donations} />

        </section>

      )}

      {!loading && hasLocation && donations.length > 0 && (

        <div className="flex flex-wrap justify-between items-center gap-3 mb-5">

          <h2 className="text-xl font-bold text-green-950">
            Available Donations
          </h2>

          <span className="bg-green-100 text-green-800 text-xs font-semibold px-3 py-2 rounded-full">
            Sorted by nearest pickup location
          </span>

        </div>

      )}

      {loading ? (

        <div className="bg-white border border-green-100 rounded-2xl p-10 text-center text-gray-500">
          Loading donations...
        </div>

      ) : donations.length === 0 ? (

        !message && (
          <div className="bg-white border border-green-100 rounded-2xl p-12 text-center">

            <h2 className="text-xl font-bold text-green-950">
              No available food donations
            </h2>

            <p className="text-gray-500 mt-2">
              New donations will appear here when food becomes available.
            </p>

          </div>
        )

      ) : (

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {donations.map((donation) => (

            <article
              key={donation.id}
              className="bg-white border border-green-100 rounded-2xl shadow-sm p-5 sm:p-6 space-y-5 min-w-0"
            >

              <div className="flex flex-wrap justify-between items-center gap-2">

                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  donation.food_category === "veg"
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-700"
                }`}>
                  {donation.food_category === "veg"
                    ? "Vegetarian"
                    : "Non-Vegetarian"}
                </span>

                <span className="bg-green-100 text-green-800 text-xs font-semibold px-3 py-1 rounded-full">
                  Available
                </span>

              </div>

              <div>

                <h2 className="text-2xl font-bold text-green-950 break-words">
                  {donation.food_name}
                </h2>

                <p className="text-gray-500 text-sm mt-2 break-words">
                  {donation.description}
                </p>

              </div>

              <div className="grid grid-cols-2 gap-3">

                <div className="bg-green-50 rounded-xl p-4">

                  <p className="text-xs text-gray-500">
                    Available Quantity
                  </p>

                  <p className="text-xl font-bold text-green-900 mt-1">
                    {donation.remaining_quantity} {donation.quantity_unit}
                  </p>

                </div>

                <div className="bg-blue-50 rounded-xl p-4">

                  <p className="text-xs text-gray-500">
                    Distance
                  </p>

                  <p className="text-xl font-bold text-blue-800 mt-1">
                    {donation.distance !== null
                      ? `${donation.distance.toFixed(2)} km`
                      : "Unavailable"}
                  </p>

                  {donation.distance !== null && (
                    <p className="text-xs text-gray-500 mt-1">
                      Straight-line distance
                    </p>
                  )}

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
                  <p className="text-gray-500">Storage Details</p>

                  <p className="font-medium mt-1 break-words">
                    {donation.storage_details || "Not specified"}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Allergens</p>

                  <p className="font-medium mt-1 break-words">
                    {donation.allergens || "Not specified"}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Pickup Address</p>

                  <p className="font-medium mt-1 break-words">
                    {donation.pickup_address}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Prepared At</p>

                  <p className="font-medium mt-1">
                    {new Date(donation.prepared_at).toLocaleString()}
                  </p>
                </div>

              </div>

              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">

                <p className="text-xs font-semibold text-amber-800">
                  PICKUP DEADLINE
                </p>

                <p className="text-sm font-bold text-amber-900 mt-1">
                  {new Date(donation.pickup_deadline).toLocaleString()}
                </p>

              </div>

              <p className="text-xs text-green-800 bg-green-50 rounded-lg p-3">
                Food safety declared by donor. Not independently verified.
              </p>

              <button
                onClick={() => claimFood(donation)}
                disabled={claiming !== null}
                className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-3 rounded-xl transition"
              >
                {claiming === donation.id
                  ? "Claiming..."
                  : "Claim Food →"}
              </button>

            </article>

          ))}

        </div>

      )}

    </RoleDashboard>
  );
}