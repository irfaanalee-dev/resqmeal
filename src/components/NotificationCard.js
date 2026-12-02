"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function NotificationCard() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let channel;
    let active = true;

    async function initialize() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user || !active) return;

      async function loadCount() {
        const { count, error } = await supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("is_read", false);

        if (!error && active) setCount(count || 0);
      }

      channel = supabase
        .channel("notification-count-" + user.id)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${user.id}`,
          },
          loadCount
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") loadCount();
        });

      await loadCount();
    }

    initialize();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  return (
    <Link
      href="/dashboard/notifications"
      className="bg-white border border-green-100 p-6 rounded-2xl shadow-sm hover:shadow-md hover:border-green-400 transition"
    >

      <div className="flex justify-between items-center">

        <span className="inline-flex items-center justify-center bg-green-100 text-green-800 rounded-xl w-12 h-12">

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
            <path d="M10 21h4" />
          </svg>

        </span>

        {count > 0 && (
          <span className="bg-red-100 text-red-700 text-xs font-semibold px-3 py-1 rounded-full">
            {count} unread
          </span>
        )}

      </div>

      <h2 className="text-xl font-bold text-green-950 mt-4">
        Notifications
      </h2>

      <p className="text-gray-500 text-sm mt-2">
        Stay updated on food donations, claims and deliveries.
      </p>

      <p className="text-green-700 font-semibold text-sm mt-5">
        View notifications →
      </p>

    </Link>
  );
}