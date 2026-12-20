
import LaboratoryDashboard from "@/components/hospital/laboratory-dashboard";

export default function LaboratoryPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-[1600px] space-y-6">
        <LaboratoryDashboard />
      </div>
    </main>
  );
}
