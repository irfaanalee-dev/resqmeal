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
      className="bg-white p-6 rounded-xl shadow hover:bg-green-100"
    >
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold">Notifications</h2>

        {count > 0 && (
          <span className="bg-red-600 text-white px-3 py-1 rounded-full">
            {count}
          </span>
        )}
      </div>

      <p>View food rescue updates.</p>
    </Link>
  );
}