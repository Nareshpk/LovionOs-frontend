import { API_URL } from "@/lib/api";

export type OPDPatient = {
    _id: string;
    uhid?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    gender?: string;
};

export type OPDDoctor = {
    _id: string;
    doctorCode?: string;
    firstName?: string;
    lastName?: string;
    specialization?: string;
};

export type OPDRegistration = {
    _id: string;
    registrationNumber: string;
    registrationDate: string;
    visitType: string;
    departmentName?: string;
    chiefComplaint?: string;
    priority?: string;
    status: string;
    patientId?: OPDPatient | string | null;
    doctorId?: OPDDoctor | string | null;
};

export type OPDQueueEntry = {
    _id: string;
    tokenNumber: number;
    queueDate: string;
    visitType: string;
    departmentName?: string;
    chiefComplaint?: string;
    priority: "NORMAL" | "URGENT" | "EMERGENCY";
    status: "WAITING" | "IN_CONSULTATION" | "COMPLETED" | "SKIPPED" | "CANCELLED";
    patientId?: OPDPatient | string | null;
    doctorId?: OPDDoctor | string | null;
};

export type OPDManagementDashboard = {
    filters: {
        fromDate: string;
        toDate: string;
        doctorId?: string | null;
        departmentName?: string | null;
    };
    summary: {
        totalOPDPatients: number;
        totalRegistrations: number;
        activeRegistrations: number;
        cancelledRegistrations: number;
        totalQueueEntries: number;
        waitingPatients: number;
        patientsInConsultation: number;
        queueCompleted: number;
        skippedPatients: number;
        cancelledQueueEntries: number;
        urgentQueuePatients: number;
        totalConsultations: number;
        draftConsultations: number;
        inProgressConsultations: number;
        completedConsultations: number;
        cancelledConsultations: number;
    };
    doctorWise: Array<{
        doctorId: string;
        doctorCode?: string;
        doctorName?: string;
        specialization?: string;
        totalPatients: number;
        registered: number;
    }>;
    departmentWise: Array<{
        departmentName: string;
        totalPatients: number;
        registered: number;
        cancelled: number;
    }>;
    dailyRegistrations: Array<{
        date: string;
        registrations: number;
    }>;
    recentRegistrations: OPDRegistration[];
    patientQueue: OPDQueueEntry[];
};

function getToken() {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("pharmaos_token") || "";
}

export async function getOPDManagementDashboard(params: {
    fromDate: string;
    toDate: string;
    doctorId?: string;
    departmentName?: string;
}): Promise<OPDManagementDashboard> {
    const query = new URLSearchParams();
    query.set("fromDate", params.fromDate);
    query.set("toDate", params.toDate);
    if (params.doctorId) query.set("doctorId", params.doctorId);
    if (params.departmentName?.trim()) {
        query.set("departmentName", params.departmentName.trim());
    }

    const response = await fetch(
        `${API_URL}/hospital/opd/management/dashboard?${query.toString()}`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${getToken()}`,
            },
            cache: "no-store",
        }
    );

    const result = await response.json().catch(() => null);

    if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Unable to load OPD management dashboard");
    }

    // Backend response: { success, message, data: { summary, doctorWise, ... } }
    return result.data as OPDManagementDashboard;
}
