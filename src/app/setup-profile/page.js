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
    return (
      <main className="min-h-screen flex items-center justify-center bg-green-50">
        <p className="text-green-800 font-medium">
          {message || "Loading your profile..."}
        </p>
      </main>
    );
  }

  const inputStyle =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 transition";

  const roles = [
    {
      value: "donor",
      title: "Food Donor",
      description: "Donate surplus food",
    },
    {
      value: "ngo",
      title: "NGO",
      description: "Receive food donations",
    },
    {
      value: "volunteer",
      title: "Volunteer",
      description: "Collect and deliver food",
    },
  ];

  return (
    <main className="min-h-screen bg-green-50 text-gray-900 px-4 py-10">

      <div className="max-w-2xl mx-auto">

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-green-800">
            ResQMeal
          </h1>

          <p className="text-gray-500 text-sm mt-2">
            Rescue Food. Reduce Waste.
          </p>
        </div>

        <form
          onSubmit={saveProfile}
          className="bg-white rounded-3xl border border-green-100 shadow-sm p-6 sm:p-10 space-y-6"
        >

          <div>
            <span className="text-xs font-semibold text-green-700 uppercase tracking-wider">
              Account Setup
            </span>

            <h2 className="text-3xl font-bold text-green-950 mt-2">
              Complete your profile
            </h2>

            <p className="text-gray-500 mt-2 text-sm">
              Tell us about yourself and how you would like
              to contribute to food rescue.
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-semibold">
              Name / Organization Name
            </label>

            <input
              id="name"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputStyle}
              required
            />
          </div>

          <div className="space-y-3">

            <label className="text-sm font-semibold">
              Choose your role
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">

              {roles.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setRole(item.value)}
                  aria-pressed={role === item.value}
                  className={`rounded-xl border-2 p-4 text-left transition cursor-pointer ${
                    role === item.value
                      ? "border-green-600 bg-green-50"
                      : "border-gray-200 hover:border-green-300"
                  }`}
                >
                  <p className="font-semibold text-green-950">
                    {item.title}
                  </p>

                  <p className="text-xs text-gray-500 mt-2">
                    {item.description}
                  </p>
                </button>
              ))}

            </div>
          </div>

          {role === "donor" && (
            <div className="space-y-2">

              <label htmlFor="donorType" className="text-sm font-semibold">
                Donor Type
              </label>

              <select
                id="donorType"
                value={donorType}
                onChange={(e) => setDonorType(e.target.value)}
                className={inputStyle}
              >
                <option value="hotel">Hotel</option>
                <option value="restaurant">Restaurant</option>
                <option value="catering">Catering Service</option>
                <option value="marriage_hall">Marriage Hall</option>
                <option value="canteen">Canteen</option>
                <option value="bakery">Bakery</option>
                <option value="individual">Individual</option>
              </select>

            </div>
          )}

          <div className="space-y-2">

            <label htmlFor="phone" className="text-sm font-semibold">
              Phone Number
            </label>

            <input
              id="phone"
              type="tel"
              placeholder="Enter your phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputStyle}
              required
            />

          </div>

          <div className="space-y-2">

            <label htmlFor="address" className="text-sm font-semibold">
              Address
            </label>

            <textarea
              id="address"
              placeholder="Enter your complete address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={inputStyle}
              rows={3}
              required
            />

          </div>

          {role === "ngo" && (
            <div className="space-y-3 rounded-xl border border-green-200 bg-green-50 p-4">

              <h3 className="font-semibold text-green-900">
                NGO Delivery Location
              </h3>

              <p className="text-sm text-gray-600">
                Select the exact location where volunteers
                should deliver the food.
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

          {message && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-green-700 hover:bg-green-800 text-white font-semibold py-4 transition cursor-pointer disabled:opacity-60"
          >
            {loading ? "Saving your profile..." : "Complete Profile →"}
          </button>

          <p className="text-center text-xs text-gray-500">
            Together, we can reduce food waste and support communities.
          </p>

        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          © 2026 ResQMeal
        </p>

      </div>
    </main>
  );
}