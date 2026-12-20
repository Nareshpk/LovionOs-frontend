
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BedDouble,
  HeartPulse,
  Wind,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";



import {
  Badge,
  Button,
  Cell,
  Empty,
  ErrorMessage,
  Loading,
  Panel,
  StatCard,
  Table,
} from "@/components/icu/IcuUI";
import { icuApi, patientName } from "@/lib/icu-api";

export default function IcuDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    try {
      setError("");
      setData(await icuApi.dashboard());
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Loading />;

  return (
    <div className="space-y-5">
      {/* Refresh Button */}
      <div className="flex justify-end">
        <Button variant="secondary" onClick={load}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Error Message */}
      {error && <ErrorMessage message={error} />}

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total ICU Beds"
          value={data?.beds?.total ?? 0}
          icon={BedDouble}
        />

        <StatCard
          label="Available Beds"
          value={data?.beds?.available ?? 0}
          icon={BedDouble}
          tone="blue"
        />

        <StatCard
          label="Occupied Beds"
          value={data?.beds?.occupied ?? 0}
          icon={HeartPulse}
          tone="amber"
        />

        <StatCard
          label="Critical Patients"
          value={data?.admissions?.critical ?? 0}
          icon={Activity}
          tone="rose"
        />
      </div>

      {/* ICU Overview */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Bed Availability">
          <div className="space-y-3 text-sm">
            {Object.entries(data?.beds || {}).map(
              ([key, value]: any) => (
                <div
                  key={key}
                  className="flex justify-between"
                >
                  <span className="capitalize text-slate-500">
                    {key} beds
                  </span>

                  <b className="text-slate-900">
                    {value}
                  </b>
                </div>
              )
            )}
          </div>
        </Panel>

        <Panel title="ICU Admissions">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">
              Active admissions
            </span>

            <span className="text-3xl font-bold text-slate-900">
              {data?.admissions?.active ?? 0}
            </span>
          </div>

          <Link
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
            href="/dashboard/hospital/icu/admissions"
          >
            Manage admissions
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </Panel>

        <Panel title="Ventilator Status">
          <div className="flex items-center gap-3">
            <Wind className="h-8 w-8 text-teal-700" />

            <div>
              <p className="text-2xl font-bold text-slate-900">
                {data?.ventilators?.inUse ?? 0}
              </p>

              <p className="text-xs text-slate-500">
                Currently in use
              </p>
            </div>
          </div>

          <p className="mt-3 text-sm text-slate-500">
            Available: {data?.ventilators?.available ?? 0}
          </p>
        </Panel>
      </div>

      {/* Current ICU Patients */}
      <Panel title="Current ICU Patients">
        {data?.recentAdmissions?.length ? (
          <Table
            headers={[
              "Patient",
              "Bed",
              "Diagnosis",
              "Acuity",
              "Admitted",
            ]}
          >
            {data.recentAdmissions.map((item: any) => (
              <tr key={item._id}>
                <Cell>
                  {patientName(item.patientId)}
                </Cell>

                <Cell>
                  {item.bedId?.bedNumber || "—"}
                </Cell>

                <Cell>
                  {item.diagnosis}
                </Cell>

                <Cell>
                  <Badge
                    tone={
                      item.acuity === "CRITICAL"
                        ? "rose"
                        : item.acuity === "WATCH"
                          ? "amber"
                          : "teal"
                    }
                  >
                    {item.acuity}
                  </Badge>
                </Cell>

                <Cell>
                  {item.admittedAt
                    ? new Date(item.admittedAt).toLocaleString()
                    : "—"}
                </Cell>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>No active ICU admissions.</Empty>
        )}
      </Panel>
    </div>
  );
}
