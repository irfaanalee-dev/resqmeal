"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import RoleDashboard from "@/components/RoleDashboard";
import dynamic from "next/dynamic";

const LocationPicker = dynamic(
  () => import("@/components/LocationPicker"),
  { ssr: false }
);

export default function PostFood() {
  const router = useRouter();

  const [form, setForm] = useState({
    food_name: "",
    description: "",
    food_category: "veg",
    quantity: "",
    quantity_unit: "kg",
    packaging_type: "packed",
    packaging_fee: 0,
    prepared_at: "",
    pickup_deadline: "",
    storage_details: "",
    allergens: "",
    pickup_address: "",
    safety_declaration: false,
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);

  function change(e) {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function postFood(e) {
    e.preventDefault();
    setMessage("");

    if (latitude === null || longitude === null) {
      setMessage("Please select the exact pickup location on the map.");
      return;
    }

    const prepared = new Date(form.prepared_at);
    const deadline = new Date(form.pickup_deadline);

    if (prepared > new Date()) {
      setMessage("Preparation time cannot be in the future.");
      return;
    }

    if (deadline <= new Date() || deadline <= prepared) {
      setMessage("Enter a valid future pickup deadline.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.rpc("post_donation", {
        p_latitude: latitude,
        p_longitude: longitude,
        p_food_name: form.food_name.trim(),
        p_description: form.description,
        p_food_category: form.food_category,
        p_quantity: Number(form.quantity),
        p_quantity_unit: form.quantity_unit,
        p_packaging_type: form.packaging_type,
        p_packaging_fee: Number(form.packaging_fee),
        p_prepared_at: prepared.toISOString(),
        p_pickup_deadline: deadline.toISOString(),
        p_storage_details: form.storage_details,
        p_allergens: form.allergens,
        p_pickup_address: form.pickup_address.trim(),
        p_safety_declaration: form.safety_declaration,
      });

      if (error) throw error;

      router.replace("/dashboard/donor/my-donations");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  const input =
    "w-full min-w-0 border border-gray-200 rounded-xl px-4 py-3 bg-white text-gray-900 focus:border-green-600 transition";

  const label = "block text-sm font-semibold text-gray-700 mb-2";

  const section =
    "bg-white border border-green-100 rounded-2xl shadow-sm p-5 sm:p-8 space-y-5";

  return (
    <RoleDashboard role="donor" title="Post Food">

      <Link
        href="/dashboard/donor"
        className="text-green-700 text-sm font-semibold hover:underline"
      >
        ← Back to Dashboard
      </Link>

      <div className="max-w-4xl mt-5">

        <div className="bg-green-950 text-white rounded-2xl p-6 sm:p-8 mb-6">

          <h2 className="text-2xl font-bold">
            Give surplus food a second chance.
          </h2>

          <p className="text-green-100 text-sm mt-2">
            Provide accurate food details to help NGOs and volunteers
            coordinate a safe and timely rescue.
          </p>

        </div>

        <form onSubmit={postFood} className="space-y-6">

          {/* Food Details */}

          <section className={section}>

            <div className="border-b border-gray-100 pb-4">
              <p className="text-xs font-semibold text-green-700">
                SECTION 01
              </p>

              <h2 className="text-xl font-bold text-green-950 mt-1">
                Food Details
              </h2>
            </div>

            <div>
              <label htmlFor="food_name" className={label}>
                Food Name *
              </label>

              <input
                id="food_name"
                name="food_name"
                value={form.food_name}
                onChange={change}
                placeholder="e.g. Vegetable Biryani"
                className={input}
                required
              />
            </div>

            <div>
              <label htmlFor="description" className={label}>
                Description (Optional)
              </label>

              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={change}
                placeholder="Provide additional information about the food"
                className={input}
                rows={3}
              />
            </div>

            <div>
              <label htmlFor="food_category" className={label}>
                Food Category
              </label>

              <select
                id="food_category"
                name="food_category"
                value={form.food_category}
                onChange={change}
                className={input}
              >
                <option value="veg">Vegetarian</option>
                <option value="non_veg">Non-Vegetarian</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              <div>
                <label htmlFor="quantity" className={label}>
                  Quantity *
                </label>

                <input
                  id="quantity"
                  type="number"
                  name="quantity"
                  min="0.01"
                  step="any"
                  value={form.quantity}
                  onChange={change}
                  placeholder="e.g. 25"
                  className={input}
                  required
                />
              </div>

              <div>
                <label htmlFor="quantity_unit" className={label}>
                  Quantity Unit
                </label>

                <select
                  id="quantity_unit"
                  name="quantity_unit"
                  value={form.quantity_unit}
                  onChange={change}
                  className={input}
                >
                  <option value="kg">Kilograms</option>
                  <option value="servings">Servings</option>
                </select>
              </div>

            </div>

          </section>

          {/* Packaging Details */}

          <section className={section}>

            <div className="border-b border-gray-100 pb-4">
              <p className="text-xs font-semibold text-green-700">
                SECTION 02
              </p>

              <h2 className="text-xl font-bold text-green-950 mt-1">
                Packaging & Storage
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              <div>
                <label htmlFor="packaging_type" className={label}>
                  Packaging Type
                </label>

                <select
                  id="packaging_type"
                  name="packaging_type"
                  value={form.packaging_type}
                  onChange={change}
                  className={input}
                >
                  <option value="packed">Packed</option>
                  <option value="unpacked">Unpacked</option>
                </select>
              </div>

              <div>
                <label htmlFor="packaging_fee" className={label}>
                  Packaging Fee (₹) — Optional
                </label>

                <input
                  id="packaging_fee"
                  type="number"
                  name="packaging_fee"
                  min="0"
                  step="0.01"
                  value={form.packaging_fee}
                  onChange={change}
                  className={input}
                />

                <p className="text-xs text-gray-500 mt-2">
                  Informational only. No online payment is collected.
                </p>
              </div>

            </div>

            <div>
              <label htmlFor="storage_details" className={label}>
                Storage Details
              </label>

              <textarea
                id="storage_details"
                name="storage_details"
                value={form.storage_details}
                onChange={change}
                placeholder="Describe how the food has been stored"
                className={input}
                rows={3}
              />
            </div>

            <div>
              <label htmlFor="allergens" className={label}>
                Allergens
              </label>

              <input
                id="allergens"
                name="allergens"
                value={form.allergens}
                onChange={change}
                placeholder="Milk, nuts, eggs, etc."
                className={input}
              />
            </div>

          </section>

          {/* Pickup Details */}

          <section className={section}>

            <div className="border-b border-gray-100 pb-4">
              <p className="text-xs font-semibold text-green-700">
                SECTION 03
              </p>

              <h2 className="text-xl font-bold text-green-950 mt-1">
                Pickup Details
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              <div className="min-w-0">
                <label htmlFor="prepared_at" className={label}>
                  Prepared At *
                </label>

                <input
                  id="prepared_at"
                  type="datetime-local"
                  name="prepared_at"
                  value={form.prepared_at}
                  onChange={change}
                  className={input}
                  required
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="pickup_deadline" className={label}>
                  Pickup Deadline *
                </label>

                <input
                  id="pickup_deadline"
                  type="datetime-local"
                  name="pickup_deadline"
                  value={form.pickup_deadline}
                  onChange={change}
                  className={input}
                  required
                />
              </div>

            </div>

            <div>
              <label htmlFor="pickup_address" className={label}>
                Pickup Address *
              </label>

              <textarea
                id="pickup_address"
                name="pickup_address"
                value={form.pickup_address}
                onChange={change}
                placeholder="Enter the complete pickup address"
                className={input}
                rows={3}
                required
              />
            </div>

            <div className="rounded-xl border border-green-200 bg-green-50 p-4 space-y-3">

              <h3 className="font-semibold text-green-950">
                Pickup Location *
              </h3>

              <p className="text-sm text-gray-600">
                Select the exact pickup point matching your pickup address.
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

          </section>

          {/* Safety Declaration */}

          <section className={section}>

            <h2 className="text-xl font-bold text-green-950">
              Food Safety Declaration
            </h2>

            <label className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">

              <input
                type="checkbox"
                name="safety_declaration"
                checked={form.safety_declaration}
                onChange={change}
                className="mt-1 w-5 h-5 shrink-0 accent-green-700"
                required
              />

              <span className="text-sm text-gray-700 leading-relaxed">
                I declare that the donated food is safe for consumption
                and has been stored appropriately.
              </span>

            </label>

            {message && (
              <p role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl text-sm">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-4 rounded-xl transition"
            >
              {loading ? "Posting Donation..." : "Post Food Donation →"}
            </button>

          </section>

        </form>

      </div>

    </RoleDashboard>
  );
}