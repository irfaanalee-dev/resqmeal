
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function login(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    router.replace("/dashboard");
  }

  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-white">

      <section className="hidden lg:flex flex-col justify-center bg-green-950 text-white p-16">

        <Link href="/" className="text-3xl font-bold mb-16">
          ResQMeal
        </Link>

        <h1 className="text-5xl font-bold leading-tight">
          Rescue Food.
          <br />
          Reduce Waste.
          <br />
          <span className="text-green-300">Change Lives.</span>
        </h1>

        <p className="mt-6 text-lg text-green-100 max-w-md leading-relaxed">
          Connecting food donors, NGOs and volunteers to make
          surplus food accessible to communities.
        </p>

        <p className="mt-16 text-sm text-green-200">
          Less waste. More meals.
        </p>

      </section>

      <section className="flex items-center justify-center px-6 py-12">

        <div className="w-full max-w-md">

          <Link href="/" className="text-sm font-medium text-green-700">
            ← Back to Home
          </Link>

          <h1 className="text-3xl font-bold text-green-950 mt-8">
            Welcome back
          </h1>

          <p className="text-gray-500 mt-2 mb-8">
            Sign in to your ResQMeal account.
          </p>

          <form onSubmit={login} className="space-y-5">

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>

              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>

              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
                required
              />
            </div>

            {message && (
              <p className="bg-red-50 text-red-700 rounded-lg p-3 text-sm">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>

          </form>

          <p className="text-center text-gray-600 mt-6 text-sm">
            New to ResQMeal?{" "}
            <Link href="/register" className="text-green-700 font-semibold">
              Create an account
            </Link>
          </p>

        </div>

      </section>

    </main>
  );
}
