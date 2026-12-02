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
    <main className="min-h-screen bg-[#f8faf9] text-gray-900">

      {/* Header */}

      <header className="bg-white border-b border-green-100">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap justify-between items-center gap-4">

          <Link
            href="/dashboard"
            className="text-2xl font-bold text-green-950"
          >
            ResQ<span className="text-green-600">Meal</span>
          </Link>

          <nav className="flex items-center gap-4 sm:gap-6">

            <Link
              href="/dashboard"
              className="text-sm font-medium text-gray-600 hover:text-green-700"
            >
              Dashboard
            </Link>

            <button
              onClick={logout}
              className="border border-red-200 text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg text-sm font-semibold transition"
            >
              Logout
            </button>

          </nav>

        </div>

      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">

        <Link
          href="/dashboard"
          className="text-green-700 text-sm font-semibold hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-6">

          <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
            Activity Centre
          </p>

          <h1 className="text-3xl font-bold text-green-950 mt-2">
            Notifications
          </h1>

          <p className="text-gray-500 mt-2">
            Stay informed about your food rescue activities.
          </p>

        </div>

        {/* Notification Summary */}

        <div className="bg-green-950 text-white rounded-2xl p-6 sm:p-8 mt-6">

          <div className="flex flex-wrap justify-between items-center gap-5">

            <div>

              <p className="text-green-200 text-sm">
                Unread Notifications
              </p>

              <p className="text-4xl font-bold mt-2">
                {loading ? "—" : unreadCount}
              </p>

              <p className="text-green-100 text-sm mt-2">
                Keep track of your latest updates.
              </p>

            </div>

            <button
              onClick={markAllAsRead}
              disabled={!userId || unreadCount === 0}
              className="bg-white text-green-900 px-5 py-3 rounded-xl text-sm font-semibold hover:bg-green-100 transition"
            >
              Mark All as Read
            </button>

          </div>

        </div>

        {message && (
          <p
            role="alert"
            className="bg-red-50 text-red-700 p-4 rounded-xl mt-6"
          >
            {message}
          </p>
        )}

        <div className="flex justify-between items-center mt-8 mb-4">

          <h2 className="text-xl font-bold text-green-950">
            Recent Activity
          </h2>

          {!loading && (
            <span className="text-sm text-gray-500">
              {notifications.length} total
            </span>
          )}

        </div>

        {loading ? (

          <div className="bg-white border border-green-100 rounded-2xl p-10 text-center text-gray-500">
            Loading notifications...
          </div>

        ) : notifications.length === 0 ? (

          !message && (
            <div className="bg-white border border-green-100 rounded-2xl p-12 text-center">

              <h2 className="text-xl font-bold text-green-950">
                No notifications yet
              </h2>

              <p className="text-gray-500 mt-2">
                Updates about donations, claims and deliveries
                will appear here.
              </p>

            </div>
          )

        ) : (

          <div className="space-y-4">

            {notifications.map((notification) => (

              <article
                key={notification.id}
                className={`rounded-2xl border shadow-sm p-5 sm:p-6 ${
                  notification.is_read
                    ? "bg-white border-gray-200"
                    : "bg-green-50 border-green-200 border-l-4 border-l-green-600"
                }`}
              >

                <div className="flex items-start gap-4">

                  <div className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${
                    notification.is_read
                      ? "bg-gray-100 text-gray-500"
                      : "bg-green-100 text-green-800"
                  }`}>

                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                      <path d="M10 21h4" />
                    </svg>

                  </div>

                  <div className="flex-1 min-w-0">

                    <div className="flex flex-wrap justify-between items-center gap-2">

                      <span className="text-xs font-semibold text-gray-500">
                        Food Rescue Update
                      </span>

                      {!notification.is_read && (
                        <span className="bg-green-200 text-green-900 text-xs font-semibold px-3 py-1 rounded-full">
                          New
                        </span>
                      )}

                    </div>

                    <p className={`mt-2 break-words ${
                      notification.is_read
                        ? "text-gray-700"
                        : "font-semibold text-green-950"
                    }`}>
                      {notification.message}
                    </p>

                    <p className="text-xs text-gray-500 mt-3">
                      {new Date(notification.created_at).toLocaleString()}
                    </p>

                    {!notification.is_read && (

                      <button
                        onClick={() => markAsRead(notification.id)}
                        className="text-green-700 text-sm font-semibold mt-4 hover:underline"
                      >
                        ✓ Mark as Read
                      </button>

                    )}

                  </div>

                </div>

              </article>

            ))}

          </div>

        )}

        <footer className="border-t border-gray-200 mt-12 pt-6 flex flex-wrap justify-between gap-3 text-xs text-gray-500">

          <p>© 2026 ResQMeal</p>

          <p>Less waste. More meals.</p>

        </footer>

      </div>

    </main>
  );
}