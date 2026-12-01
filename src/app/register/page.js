"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function register(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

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
      setMessage("Registration successful. Check your email to verify your account.");
    }

    setLoading(false);
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-green-50">
      <form
        onSubmit={register}
        className="bg-white text-gray-900 p-8 rounded-xl shadow-md w-full max-w-md space-y-4"
      >
        <h1 className="text-3xl font-bold text-green-700">
          ResQMeal
        </h1>

        <h2 className="text-xl font-semibold">Create Account</h2>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border p-3 rounded"
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border p-3 rounded"
          minLength={8}
          required
        />

        <button
          disabled={loading}
          className="w-full bg-green-700 text-white p-3 rounded"
        >
          {loading ? "Registering..." : "Register"}
        </button>

        <p className="text-sm">{message}</p>

        <p>
          Already have an account?{" "}
          <Link href="/login" className="text-green-700">
            Login
          </Link>
        </p>
      </form>
    </main>
  );
}