
"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function register(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setSuccess(false);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setSuccess(true);
      setMessage(
        "Registration successful. Check your email to verify your account."
      );
    }

    setLoading(false);
  }

  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-white">

      <section className="hidden lg:flex flex-col justify-center bg-green-950 text-white p-16">

        <Link href="/" className="text-3xl font-bold mb-16">
          ResQMeal
        </Link>

        <h1 className="text-5xl font-bold leading-tight">
          Be part of
          <br />
          <span className="text-green-300">the change.</span>
        </h1>

        <p className="mt-6 text-lg text-green-100 max-w-md leading-relaxed">
          Join a community working together to reduce food
          waste and support people in need.
        </p>

        <div className="mt-10 space-y-4 text-green-100">
          <p>✓ Donate surplus food</p>
          <p>✓ Connect with nearby food donors</p>
          <p>✓ Volunteer for food rescue and delivery</p>
        </div>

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
            Create your account
          </h1>

          <p className="text-gray-500 mt-2 mb-8">
            Start your journey with ResQMeal.
          </p>

          <form onSubmit={register} className="space-y-5">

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
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-green-600"
                minLength={8}
                required
              />

              <p className="text-xs text-gray-500 mt-2">
                Password must contain at least 8 characters.
              </p>
            </div>

            {message && (
              <p className={`rounded-lg p-3 text-sm ${
                success
                  ? "bg-green-50 text-green-700"
                  : "bg-red-50 text-red-700"
              }`}>
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>

          </form>

          <p className="text-center text-gray-600 mt-6 text-sm">
            Already have an account?{" "}
            <Link href="/login" className="text-green-700 font-semibold">
              Sign In
            </Link>
          </p>

        </div>

      </section>

    </main>
  );
}
