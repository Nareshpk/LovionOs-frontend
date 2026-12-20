import AuditLogsView from "@/components/audit-logs/audit-logs-view";

export const metadata = {
  title: "Audit Logs | PharmaOS",
  description: "Monitor and review activity across your hospital.",
};

export default function AuditLogsPage() {
  return <AuditLogsView />;
}
