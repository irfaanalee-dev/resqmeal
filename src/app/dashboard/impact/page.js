"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import useRealtimeUpdates from "@/hooks/useRealtimeUpdates";

export default function ImpactDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadStats() {
    try {
      const { data, error } = await supabase.rpc(
        "get_impact_stats"
      );

      if (error) throw error;

      setStats(data);
      setMessage("");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStats();
  }, []);

  useRealtimeUpdates(
    "impact-dashboard",
    ["donations", "claims", "deliveries"],
    loadStats
  );

  const cards = [
    {
      title: "Total Donations",
      value: stats?.total_donations
    },
    {
      title: "Successful Rescues",
      value: stats?.successful_rescues
    },
    {
      title: "Food Rescued",
      value: `${stats?.food_rescued_kg ?? 0} kg`
    },
    {
      title: "Servings Rescued",
      value: stats?.servings_rescued
    },
    {
      title: "Active Rescues",
      value: stats?.active_rescues
    },
    {
      title: "Rescue Success Rate",
      value: `${stats?.success_rate ?? 0}%`
    }
  ];

  return (
    <div className="min-h-screen bg-green-50">

      <header className="bg-green-800 text-white p-4">
        <h1 className="text-xl font-bold">ResQMeal</h1>
      </header>

      <main className="max-w-5xl mx-auto p-6">

        <h1 className="text-3xl font-bold text-green-800">
          Impact Dashboard
        </h1>

        <p className="text-gray-600 mt-2 mb-6">
          Together, we reduce food waste and fight hunger.
        </p>

        <div className="flex justify-between mb-6">

          <Link
            href="/dashboard"
            className="text-green-700"
          >
            Back to Dashboard
          </Link>

          <button
            onClick={loadStats}
            className="bg-green-700 text-white px-4 py-2 rounded"
          >
            Refresh
          </button>

        </div>

        <p className="text-red-600 mb-4">{message}</p>

        {loading ? (
          <p>Loading impact statistics...</p>
        ) : stats ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">

            {cards.map((card) => (
              <div
                key={card.title}
                className="bg-white p-6 rounded-xl shadow border border-green-100"
              >

                <h2 className="text-gray-600 font-semibold">
                  {card.title}
                </h2>

                <p className="text-3xl font-bold text-green-700 mt-3">
                  {card.value}
                </p>

              </div>
            ))}

          </div>
        ) : (
          <p>Unable to load impact statistics.</p>
        )}

      </main>

    </div>
  );
}