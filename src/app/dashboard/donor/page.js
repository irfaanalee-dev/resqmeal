import Link from "next/link";
import RoleDashboard from "@/components/RoleDashboard";
import NotificationCard from "@/components/NotificationCard";

export default function DonorDashboard() {
  return (
    <RoleDashboard role="donor" title="Donor Dashboard">

      <div className="mb-8 rounded-2xl bg-green-950 text-white p-6 sm:p-8">
        <p className="text-green-300 text-sm font-semibold">
          DONOR WORKSPACE
        </p>

        <h2 className="text-3xl font-bold mt-2">
          Turn surplus food into support.
        </h2>

        <p className="text-green-100 mt-3">
          Donate surplus food and help communities while reducing food waste.
        </p>

        <Link
          href="/dashboard/donor/post-food"
          className="inline-block mt-6 bg-white text-green-900 px-6 py-3 rounded-xl font-semibold hover:bg-green-100 transition"
        >
          + Post Food Donation
        </Link>
      </div>

      <h2 className="text-xl font-bold text-green-950 mb-4">
        Quick Actions
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

        <Link
          href="/dashboard/donor/post-food"
          className="group bg-white border border-green-100 p-6 rounded-2xl shadow-sm hover:shadow-md hover:border-green-400 transition"
        >
          <span className="inline-block bg-green-100 text-green-800 rounded-xl px-4 py-3 font-bold">
            +
          </span>

          <h2 className="text-xl font-bold text-green-950 mt-4">
            Post Food
          </h2>

          <p className="text-gray-500 text-sm mt-2">
            Create a new donation and share available surplus food.
          </p>

          <p className="text-green-700 font-semibold text-sm mt-5">
            Create donation →
          </p>
        </Link>

        <Link
          href="/dashboard/donor/my-donations"
          className="group bg-white border border-green-100 p-6 rounded-2xl shadow-sm hover:shadow-md hover:border-green-400 transition"
        >
          <span className="inline-block bg-green-100 text-green-800 rounded-xl px-4 py-3 font-bold">
            02
          </span>

          <h2 className="text-xl font-bold text-green-950 mt-4">
            My Donations
          </h2>

          <p className="text-gray-500 text-sm mt-2">
            View your donations and track their rescue progress.
          </p>

          <p className="text-green-700 font-semibold text-sm mt-5">
            View donations →
          </p>
        </Link>

        

        <NotificationCard />

      </div>

    </RoleDashboard>
  );
}