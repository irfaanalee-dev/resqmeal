"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Fraunces } from "next/font/google";
import { supabase } from "@/lib/supabase";

const display = Fraunces({ subsets: ["latin"], weight: ["600", "700"] });

const roles = [
  {
    icon: "🍲",
    title: "Food donors",
    description:
      "Restaurants, hotels, caterers and individuals post surplus food with a pickup deadline and safety details.",
    cta: "Donate food",
  },
  {
    icon: "🏠",
    title: "NGOs and shelters",
    description:
      "See what is available nearby, claim it in one tap, and know exactly when it will arrive.",
    cta: "Find food",
  },
  {
    icon: "🛵",
    title: "Volunteers",
    description:
      "Pick up a nearby request, navigate with Google Maps, and deliver food before it spoils.",
    cta: "Start helping",
  },
];

const journey = [
  ["Donate", "A donor posts surplus food."],
  ["Claim", "An NGO claims it instantly."],
  ["Deliver", "A volunteer collects and delivers."],
  ["Confirm", "The NGO confirms receipt."],
];

const features = [
  ["Live status updates", "Every step changes on screen without a refresh."],
  ["Maps and navigation", "Pickup and delivery pins with one-tap directions."],
  ["Food safety details", "Prepared time, storage, allergens and a donor declaration."],
  ["No double claims", "The database allows only one NGO to claim the same food."],
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(q.matches);
  }, []);
  return reduced;
}

function CountUp({ value, suffix = "" }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const target = Number(value);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (Number.isNaN(target)) return;
    if (reduced) {
      setShown(target);
      return;
    }
    const el = ref.current;
    let frame;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const run = (now) => {
          const t = Math.min((now - start) / 1400, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          setShown(target * eased);
          if (t < 1) frame = requestAnimationFrame(run);
        };
        frame = requestAnimationFrame(run);
      },
      { threshold: 0.4 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, reduced]);

  if (Number.isNaN(target)) return <span ref={ref}>{value}</span>;

  const text = Number.isInteger(target)
    ? Math.round(shown).toLocaleString()
    : shown.toFixed(1);

  return (
    <span ref={ref}>
      {text}
      {suffix}
    </span>
  );
}

function RescueJourney() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setActive((a) => (a + 1) % journey.length), 2000);
    return () => clearInterval(id);
  }, [reduced]);

  return (
    <div className="relative">
      <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-green-300/40 to-green-600/20 blur-xl" />
      <div className="relative bg-white rounded-3xl border border-green-100 shadow-2xl shadow-green-900/10 p-6 md:p-8">
        <div className="flex items-center justify-between">
          <h2 className={`${display.className} text-2xl md:text-3xl text-green-950`}>
            One meal, four steps
          </h2>
          <span className="flex items-center gap-2 text-xs font-medium text-green-800 bg-green-50 rounded-full px-3 py-1.5">
            <span className="relative flex h-2 w-2">
              <span className="rs-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-green-600" />
            </span>
            Live
          </span>
        </div>

        <ol className="mt-6 space-y-3">
          {journey.map(([title, text], i) => {
            const isActive = i === active;
            const isDone = i < active;
            return (
              <li
                key={title}
                className={`flex items-center gap-4 rounded-2xl p-4 border transition-all duration-500 ${
                  isActive
                    ? "bg-green-800 border-green-800 text-white scale-[1.03] shadow-lg shadow-green-900/20"
                    : isDone
                    ? "bg-green-50 border-green-100 text-green-950"
                    : "bg-white border-green-100 text-green-950"
                }`}
              >
                <div
                  className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center font-bold transition-colors duration-500 ${
                    isActive
                      ? "bg-white text-green-800"
                      : isDone
                      ? "bg-green-600 text-white"
                      : "bg-green-100 text-green-800"
                  }`}
                >
                  {isDone ? "✓" : i + 1}
                </div>
                <div>
                  <p className="font-semibold text-lg leading-tight">{title}</p>
                  <p className={`text-sm ${isActive ? "text-green-100" : "text-gray-600"}`}>
                    {text}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export default function Home() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    async function loadStats() {
      const { data, error } = await supabase.rpc("get_public_impact_stats");
      if (!error) setStats(data);
    }
    loadStats();
  }, []);

  const impact = [
    { title: "Food rescued", value: stats?.food_rescued_kg ?? 0, suffix: " kg" },
    { title: "Servings rescued", value: stats?.servings_rescued ?? 0, suffix: "" },
    { title: "Successful rescues", value: stats?.successful_rescues ?? 0, suffix: "" },
    { title: "Total donations", value: stats?.total_donations ?? 0, suffix: "" },
  ];

  return (
    <main className="min-h-screen bg-white text-gray-800">
      <style>{`
        html { scroll-behavior: smooth; }
        @keyframes rs-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-24px) } }
        @keyframes rs-ping { 75%,100% { transform: scale(2.2); opacity: 0 } }
        .rs-blob { animation: rs-float 9s ease-in-out infinite; }
        .rs-blob-2 { animation-duration: 12s; animation-delay: -4s; }
        .rs-ping { animation: rs-ping 1.6s cubic-bezier(0,0,.2,1) infinite; }
        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
          .rs-blob, .rs-ping { animation: none; }
        }
      `}</style>

      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/80 border-b border-green-100">
        <nav className="max-w-7xl mx-auto px-5 py-4 flex items-center justify-between gap-4">
          <Link href="/" className={`${display.className} text-3xl font-bold text-green-900`}>
            ResQ<span className="text-green-600">Meal</span>
          </Link>

          <div className="hidden md:flex gap-8 text-base font-medium text-gray-600">
            <a href="#how-it-works" className="hover:text-green-800 transition-colors">
              How it works
            </a>
            <a href="#why" className="hover:text-green-800 transition-colors">
              Why ResQMeal
            </a>
            <a href="#about" className="hover:text-green-800 transition-colors">
              About
            </a>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/login" className="font-semibold text-green-800 hover:text-green-950">
              Login
            </Link>
            <Link
              href="/register"
              className="bg-green-800 hover:bg-green-900 text-white px-5 py-3 rounded-xl text-sm font-semibold shadow-md shadow-green-900/20 transition-all hover:-translate-y-0.5"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-green-50 via-white to-green-100">
        <div className="rs-blob absolute -top-24 -left-24 h-96 w-96 rounded-full bg-green-300/40 blur-3xl" />
        <div className="rs-blob rs-blob-2 absolute -bottom-32 right-0 h-[28rem] w-[28rem] rounded-full bg-green-400/30 blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-6 py-20 md:py-28 grid lg:grid-cols-2 gap-14 items-center">
          <div>
            <h1
              className={`${display.className} text-5xl sm:text-6xl md:text-7xl font-bold text-green-950 leading-[1.05]`}
            >
              Good food deserves a
              <span className="block text-green-600">second chance.</span>
            </h1>

            <p className="mt-7 text-xl text-gray-600 leading-relaxed max-w-xl">
              ResQMeal connects food donors, NGOs and volunteers so surplus food reaches
              people in need before it goes to waste.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/register"
                className="bg-green-800 hover:bg-green-900 text-white px-8 py-4 rounded-2xl text-lg font-semibold shadow-xl shadow-green-900/25 transition-all hover:-translate-y-1 hover:shadow-2xl"
              >
                Join ResQMeal
              </Link>
              <a
                href="#how-it-works"
                className="border-2 border-green-800 text-green-800 px-8 py-4 rounded-2xl text-lg font-semibold hover:bg-green-800 hover:text-white transition-colors"
              >
                See how it works
              </a>
            </div>

            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-green-900">
              {["Free for NGOs", "Live status tracking", "Map-based pickups"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-600 text-white text-xs">
                    ✓
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <RescueJourney />
        </div>
      </section>

      <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className={`${display.className} text-4xl md:text-5xl font-bold text-green-950`}>
            Three roles. One shared purpose.
          </h2>
          <p className="mt-5 text-lg text-gray-600">
            Pick the role that fits you. Everyone you work with is on the same live board.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-7">
          {roles.map((role) => (
            <Link
              key={role.title}
              href="/register"
              className="group block bg-white border border-green-100 rounded-3xl p-8 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-green-900/10 hover:border-green-300"
            >
              <div className="w-16 h-16 rounded-2xl bg-green-100 group-hover:bg-green-800 transition-colors duration-300 flex items-center justify-center text-3xl">
                {role.icon}
              </div>
              <h3 className="mt-6 text-2xl font-bold text-green-950">{role.title}</h3>
              <p className="mt-3 text-gray-600 text-lg leading-relaxed">{role.description}</p>
              <span className="inline-flex items-center gap-2 mt-6 font-semibold text-green-700 group-hover:gap-3 transition-all">
                {role.cta}
                <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="why" className="bg-green-50">
        <div className="max-w-7xl mx-auto px-6 py-24">
          <div className="max-w-2xl mb-12">
            <h2 className={`${display.className} text-4xl md:text-5xl font-bold text-green-950`}>
              Built so food gets there on time.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map(([title, text]) => (
              <div key={title} className="border-t-4 border-green-600 bg-white rounded-b-2xl p-6 shadow-sm">
                <h3 className="text-xl font-bold text-green-950">{title}</h3>
                <p className="mt-2 text-gray-600 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {stats && (
        <section id="impact" className="relative overflow-hidden bg-green-900 text-white">
          <div className="absolute -top-20 right-10 h-72 w-72 rounded-full bg-green-500/20 blur-3xl" />
          <div className="relative max-w-7xl mx-auto px-6 py-24">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <h2 className={`${display.className} text-4xl md:text-5xl font-bold`}>
                Together, we make a difference.
              </h2>
              <p className="mt-5 text-lg text-green-100">
                Every confirmed delivery keeps edible food out of the bin.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {impact.map((item) => (
                <div
                  key={item.title}
                  className="rounded-3xl bg-white/10 border border-white/15 backdrop-blur p-7 text-center"
                >
                  <p className={`${display.className} text-4xl md:text-6xl font-bold`}>
                    <CountUp value={item.value} suffix={item.suffix} />
                  </p>
                  <h3 className="mt-3 text-base md:text-lg font-medium text-green-100">
                    {item.title}
                  </h3>
                </div>
              ))}
            </div>

            <p className="text-center text-sm text-green-200/80 mt-8">
              Statistics may include demonstration records.
            </p>
          </div>
        </section>
      )}

      <section id="about" className="bg-green-950 text-white">
        <div className="max-w-4xl mx-auto px-6 py-24 text-center">
          <h2 className={`${display.className} text-4xl md:text-5xl font-bold`}>
            Less waste. More meals.
          </h2>
          <p className="mt-7 text-xl text-green-100 leading-relaxed">
            We make food redistribution simpler with location-based discovery, coordinated
            pickups and transparent delivery tracking.
          </p>
          <Link
            href="/register"
            className="inline-block mt-10 bg-white text-green-950 px-9 py-4 rounded-2xl text-lg font-semibold shadow-xl transition-all hover:-translate-y-1 hover:bg-green-100"
          >
            Create your account
          </Link>
        </div>
      </section>

      <footer className="border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <h2 className={`${display.className} font-bold text-2xl text-green-900`}>ResQMeal</h2>
            <p className="text-sm text-gray-500">Rescue food. Reduce waste.</p>
          </div>
          <p className="text-sm text-gray-500">© {new Date().getFullYear()} ResQMeal.</p>
        </div>
      </footer>
    </main>
  );
}