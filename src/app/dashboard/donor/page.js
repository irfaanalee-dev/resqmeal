import Link from "next/link";
import RoleDashboard from "@/components/RoleDashboard";
import NotificationCard from "@/components/NotificationCard";

export default function DonorDashboard() {
  return (
    <RoleDashboard role="donor" title="Donor Dashboard">

      <div className="grid md:grid-cols-3 gap-4">

        <Link href="/dashboard/donor/post-food"
          className="bg-white p-6 rounded-xl shadow hover:bg-green-100">
          <h2 className="text-xl font-bold">Post Food</h2>
          <p>Donate available surplus food.</p>
        </Link>

        <Link href="/dashboard/donor/my-donations"
          className="bg-white p-6 rounded-xl shadow hover:bg-green-100">
          <h2 className="text-xl font-bold">My Donations</h2>
          <p>View and track your donations.</p>
        </Link>

        <Link
          href="/dashboard/impact"
          className="block bg-white p-6 rounded-xl shadow"
        >
          <h2 className="text-xl font-bold text-green-700">
            Impact Dashboard
          </h2>

          <p className="text-gray-600 mt-2">
            View food rescue statistics and community impact.
          </p>
        </Link>

        <NotificationCard />

      </div>

    </RoleDashboard>
  );
}