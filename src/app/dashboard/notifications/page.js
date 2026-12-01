"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function Notifications() {
  const router = useRouter();

  const [notifications, setNotifications] = useState([]);
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadNotifications(id) {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setNotifications(data);
      setMessage("");
    }

    setLoading(false);
  }

  useEffect(() => {
    let channel;
    let active = true;

    async function initialize() {
      const { data: { user }, error } =
        await supabase.auth.getUser();

      if (!active) return;

      if (error || !user) {
        router.replace("/login");
        return;
      }

      setUserId(user.id);

      channel = supabase
        .channel("notifications-page-" + user.id)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${user.id}`,
          },
          () => loadNotifications(user.id)
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            loadNotifications(user.id);
          }
        });

      await loadNotifications(user.id);
    }

    initialize();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [router]);

  async function markAsRead(id) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      setMessage(error.message);
    } else {
      await loadNotifications(userId);
    }
  }

  async function markAllAsRead() {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    if (error) {
      setMessage(error.message);
    } else {
      await loadNotifications(userId);
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
    } else {
      router.replace("/login");
    }
  }

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  return (
    <main className="min-h-screen bg-green-50 text-gray-900">

      <header className="bg-green-800 text-white p-5 flex justify-between items-center">

        <h1 className="text-2xl font-bold">ResQMeal</h1>

        <button onClick={logout}
          className="bg-red-600 px-4 py-2 rounded">
          Logout
        </button>

      </header>

      <div className="p-6">

        <h1 className="text-3xl font-bold">
          Notifications
        </h1>

        <p className="mt-2 text-gray-600">
          {unreadCount} unread notifications
        </p>

        <div className="flex justify-between items-center my-6">

          <Link href="/dashboard" className="text-green-700">
            Back to Dashboard
          </Link>

          <button
            onClick={markAllAsRead}
            disabled={!userId || unreadCount === 0}
            className="bg-green-700 text-white px-4 py-2 rounded disabled:opacity-50">
            Mark All as Read
          </button>

        </div>

        <p className="text-red-600">{message}</p>

        {loading ? (
          <p>Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <p>No notifications yet.</p>
        ) : (
          <div className="space-y-4">

            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-5 rounded-xl shadow ${
                  notification.is_read
                    ? "bg-white"
                    : "bg-green-100 border-l-4 border-green-700"
                }`}
              >

                <p className={
                  notification.is_read ? "" : "font-semibold"
                }>
                  {notification.message}
                </p>

                <p className="text-sm text-gray-500 mt-2">
                  {new Date(notification.created_at).toLocaleString()}
                </p>

                {!notification.is_read && (
                  <button
                    onClick={() => markAsRead(notification.id)}
                    className="text-green-700 font-semibold mt-3">
                    Mark as Read
                  </button>
                )}

              </div>
            ))}

          </div>
        )}

      </div>

    </main>
  );
}