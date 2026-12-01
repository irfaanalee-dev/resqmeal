"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import dynamic from "next/dynamic";

const LocationPicker = dynamic(
  () => import("@/components/LocationPicker"),
  { ssr: false }
);

export default function SetupProfile() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [role, setRole] = useState("donor");
  const [donorType, setDonorType] = useState("restaurant");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);

  useEffect(() => {
    async function checkUser() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        setMessage(error.message);
        return;
      }

      if (data) {
        router.replace("/dashboard");
        return;
      }

      setReady(true);
    }

    checkUser();
  }, [router]);

  async function saveProfile(e) {
    e.preventDefault();
    if (role === "ngo" && (latitude === null || longitude === null)) {
      setMessage("Please select your NGO delivery location.");
      return;
    }
    setLoading(true);
    setMessage("");

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { error } = await supabase.from("profiles").insert({
      id: user.id,
      name: name.trim(),
      role,
      donor_type: role === "donor" ? donorType : null,
      phone: phone.trim(),
      address: address.trim(),
      latitude,
      longitude,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    router.replace("/dashboard");
  }

  if (!ready) {
    return <p className="p-8">{message || "Loading..."}</p>;
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-green-50">
      <form
        onSubmit={saveProfile}
        className="bg-white text-gray-900 p-8 rounded-xl shadow-md w-full max-w-md space-y-4"
      >
        <h1 className="text-2xl font-bold text-green-700">
          Complete Your Profile
        </h1>

        <input
          placeholder="Name / Organization Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border p-3 rounded"
          required
        />

        <label>Select Role</label>

        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full border p-3 rounded"
        >
          <option value="donor">Donor</option>
          <option value="ngo">NGO</option>
          <option value="volunteer">Volunteer</option>
        </select>

        {role === "donor" && (
          <select
            value={donorType}
            onChange={(e) => setDonorType(e.target.value)}
            className="w-full border p-3 rounded"
          >
            <option value="hotel">Hotel</option>
            <option value="restaurant">Restaurant</option>
            <option value="catering">Catering Service</option>
            <option value="marriage_hall">Marriage Hall</option>
            <option value="canteen">Canteen</option>
            <option value="bakery">Bakery</option>
            <option value="individual">Individual</option>
          </select>
        )}

        <input
          type="tel"
          placeholder="Phone Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full border p-3 rounded"
          required
        />

        <textarea
          placeholder="Address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="w-full border p-3 rounded"
          required
        />

        {role === "ngo" && (
          <div className="space-y-2">

            <label className="font-semibold">
              NGO Delivery Location
            </label>

            <p className="text-sm text-gray-600">
              Select the exact location of your NGO.
            </p>

            <LocationPicker
              latitude={latitude}
              longitude={longitude}
              onChange={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
            />

          </div>
        )}

        <button
          disabled={loading}
          className="w-full bg-green-700 text-white p-3 rounded"
        >
          {loading ? "Saving..." : "Save Profile"}
        </button>

        <p className="text-sm text-red-600">{message}</p>
      </form>
    </main>
  );
}