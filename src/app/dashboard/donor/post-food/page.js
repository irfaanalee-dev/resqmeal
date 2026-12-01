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

  const input = "w-full border p-3 rounded";

  return (
    <RoleDashboard role="donor" title="Post Food">

      <Link href="/dashboard/donor" className="text-green-700">
        Back to Dashboard
      </Link>

      <form onSubmit={postFood}
        className="bg-white p-6 rounded-xl shadow mt-4 max-w-2xl space-y-4">

        <label>Food Name</label>
        <input name="food_name" value={form.food_name}
          onChange={change} className={input} required />

        <label>Description</label>
        <textarea name="description" value={form.description}
          onChange={change} className={input} />

        <label>Food Category</label>
        <select name="food_category" value={form.food_category}
          onChange={change} className={input}>
          <option value="veg">Vegetarian</option>
          <option value="non_veg">Non-Vegetarian</option>
        </select>

        <label>Quantity</label>
        <input type="number" name="quantity"
          min="0.01" step="any" value={form.quantity}
          onChange={change} className={input} required />

        <label>Quantity Unit</label>
        <select name="quantity_unit" value={form.quantity_unit}
          onChange={change} className={input}>
          <option value="kg">Kilograms</option>
          <option value="servings">Servings</option>
        </select>

        <label>Packaging Type</label>
        <select name="packaging_type" value={form.packaging_type}
          onChange={change} className={input}>
          <option value="packed">Packed</option>
          <option value="unpacked">Unpacked</option>
        </select>

        <label>Packaging Fee (₹) — Optional</label>
        <input type="number" name="packaging_fee"
          min="0" step="0.01" value={form.packaging_fee}
          onChange={change} className={input} />

        <label>Prepared At</label>
        <input type="datetime-local" name="prepared_at"
          value={form.prepared_at} onChange={change}
          className={input} required />

        <label>Pickup Deadline</label>
        <input type="datetime-local" name="pickup_deadline"
          value={form.pickup_deadline} onChange={change}
          className={input} required />

        <label>Storage Details</label>
        <textarea name="storage_details"
          value={form.storage_details}
          onChange={change} className={input} />

        <label>Allergens</label>
        <input name="allergens" value={form.allergens}
          onChange={change} className={input}
          placeholder="Milk, nuts, eggs, etc." />

        <label>Pickup Address</label>
        <textarea name="pickup_address"
          value={form.pickup_address}
          onChange={change} className={input} required />
          
          <div className="space-y-2">

            <label className="font-semibold">
              Pickup Location
            </label>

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
        <label className="flex items-start gap-2">
          <input type="checkbox" name="safety_declaration"
            checked={form.safety_declaration}
            onChange={change} required />

          I declare that the donated food is safe for consumption
          and has been stored appropriately.
        </label>

        <button disabled={loading}
          className="w-full bg-green-700 text-white p-3 rounded">
          {loading ? "Posting..." : "Post Donation"}
        </button>

        <p className="text-red-600">{message}</p>

      </form>

    </RoleDashboard>
  );
}