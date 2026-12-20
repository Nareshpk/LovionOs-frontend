
"use client";

import { useEffect, useState } from "react";

import {
  extractList,
  nursingApi,
} from "@/lib/nursing-station.api";

import {
  PageShell,
  Notice,
  Panel,
  Loading,
  Empty,
} from "@/components/hospital/nursing-ui";

interface Patient {
  _id: string;
  firstName?: string;
  lastName?: string;
  uhid?: string;
  phone?: string;
}

interface Doctor {
  _id: string;
  firstName?: string;
  lastName?: string;
  doctorCode?: string;
  specialization?: string;
}

interface Ward {
  _id: string;
  wardName?: string;
}

interface Room {
  _id: string;
  roomNumber?: string;
}

interface Bed {
  _id: string;
  bedNumber?: string;
  bedCode?: string;
}

interface IPDAdmission {
  _id: string;
  admissionNumber?: string;
  admissionDate?: string;
  admissionType?: string;
  admissionReason?: string;
  status?: string;

  patientId?: Patient | string | null;
  doctorId?: Doctor | string | null;
  wardId?: Ward | string | null;
  roomId?: Room | string | null;
  bedId?: Bed | string | null;
}

function getPatientName(patient: Patient | string | null | undefined) {
  if (!patient || typeof patient === "string") {
    return "Unknown Patient";
  }

  return `${patient.firstName || ""} ${patient.lastName || ""}`.trim()
    || "Unknown Patient";
}

function getDoctorName(doctor: Doctor | string | null | undefined) {
  if (!doctor || typeof doctor === "string") {
    return "Not Assigned";
  }

  return `Dr. ${doctor.firstName || ""} ${doctor.lastName || ""}`.trim();
}

function getWardName(ward: Ward | string | null | undefined) {
  if (!ward || typeof ward === "string") return "—";
  return ward.wardName || "—";
}

function getRoomNumber(room: Room | string | null | undefined) {
  if (!room || typeof room === "string") return "—";
  return room.roomNumber || "—";
}

function getBedNumber(bed: Bed | string | null | undefined) {
  if (!bed || typeof bed === "string") return "—";
  return bed.bedNumber || bed.bedCode || "—";
}

function formatDate(date?: string) {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function NursingPatientsPage() {
  const [patients, setPatients] = useState<IPDAdmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPatients() {
      try {
        setLoading(true);
        setError("");

        const result = await nursingApi.listActiveAdmissions();

        const admissions = extractList(result) as IPDAdmission[];

        if (active) {
          // Only ADMITTED patients
          setPatients(
            admissions.filter(
              (item) => item.status === "ADMITTED"
            )
          );
        }
      } catch (err: any) {
        if (active) {
          setError(err.message || "Failed to load admitted patients.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPatients();

    return () => {
      active = false;
    };
  }, []);

  return (
    <PageShell
      title="Nursing Patients"
      description="Active IPD admissions available for nursing care and documentation."
    >
      {error && (
        <Notice tone="error">
          {error}
        </Notice>
      )}

      <Panel title={`Active Patients (${patients.length})`}>
        {loading ? (
          <Loading />
        ) : patients.length === 0 ? (
          <Empty>No admitted IPD patients found.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Admission No.</th>
                  <th className="px-4 py-3">Ward</th>
                  <th className="px-4 py-3">Room / Bed</th>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Admission Date</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>

              <tbody>
                {patients.map((row) => (
                  <tr
                    key={row._id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    {/* Patient */}
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-800">
                        {getPatientName(row.patientId)}
                      </div>

                      {typeof row.patientId === "object" &&
                        row.patientId !== null && (
                          <div className="mt-1 text-xs text-slate-500">
                            UHID: {row.patientId.uhid || "—"}
                          </div>
                        )}
                    </td>

                    {/* Admission Number */}
                    <td className="px-4 py-4 font-medium text-slate-700">
                      {row.admissionNumber || "—"}
                    </td>

                    {/* Ward */}
                    <td className="px-4 py-4 text-slate-600">
                      {getWardName(row.wardId)}
                    </td>

                    {/* Room / Bed */}
                    <td className="px-4 py-4 text-slate-600">
                      <div>{getRoomNumber(row.roomId)}</div>
                      <div className="mt-1 text-xs text-slate-400">
                        {getBedNumber(row.bedId)}
                      </div>
                    </td>

                    {/* Doctor */}
                    <td className="px-4 py-4 text-slate-600">
                      {getDoctorName(row.doctorId)}
                    </td>

                    {/* Admission Date */}
                    <td className="px-4 py-4 text-slate-600">
                      {formatDate(row.admissionDate)}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-4">
                      <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        {row.status || "ADMITTED"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </PageShell>
  );
}
