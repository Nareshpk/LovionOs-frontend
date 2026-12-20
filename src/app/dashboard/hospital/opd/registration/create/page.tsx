"use client";
import OPDRegistrationForm from "@/components/hospital/opd-registration-form";
import Link from "next/link";

export default function CreateOPDRegistrationPage() { return <main className="space-y-5 p-4 md:p-6"><div><Link href="/dashboard/hospital/opd/registration" className="text-sm font-medium text-emerald-700 hover:underline">← Back to OPD registrations</Link><h1 className="mt-3 text-2xl font-bold text-slate-900">New OPD Registration</h1><p className="mt-1 text-sm text-slate-500">Register a patient for an outpatient visit.</p></div><OPDRegistrationForm mode="create" /></main> }
