import RadiologyDashboard from "@/components/hospital/radiology-dashboard";

export default function RadiologyPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <RadiologyDashboard />
      </div>
    </main>
  );
}
