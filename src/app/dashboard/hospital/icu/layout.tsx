
import IcuShell from "@/components/icu/IcuShell";

export default function IcuLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[1600px] space-y-6 p-4 md:p-6">
      <IcuShell>{children}</IcuShell>
    </div>
  );
}
