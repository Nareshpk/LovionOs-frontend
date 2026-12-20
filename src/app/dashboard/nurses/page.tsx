



"use client";



import { useCallback, useEffect, useState } from "react";



import { API_URL } from "@/lib/api";



import NurseForm from "@/components/hospital/nurseForm";



import {



  deleteNurse,



  getNurses,



  type Nurse,



  type NurseShift,



  type NurseStatus,
  type CreateNurseResponse,
  type UpdateNurseResponse,



} from "@/lib/hospital-nurse-api";



/* ----------------------------------



   Constants



\---------------------------------- */



const statusStyles: Record<NurseStatus, string> = {



  ACTIVE: "bg-emerald-50 text-emerald-700",



  INACTIVE: "bg-slate-100 text-slate-600",



  ON_LEAVE: "bg-amber-50 text-amber-700",



};



const shiftLabel: Record<NurseShift, string> = {



  MORNING: "Morning",



  EVENING: "Evening",



  NIGHT: "Night",



  ROTATIONAL: "Rotational",



};



/* ----------------------------------



   Helpers



\---------------------------------- */



function getDepartmentName(nurse: Nurse): string {



  const department = nurse.departmentId;



  if (department && typeof department === "object") {



    return department.departmentName || "—";



  }



  return "—";



}



function getWardName(nurse: Nurse): string {



  const ward = nurse.wardId;



  if (ward && typeof ward === "object") {



    return ward.wardName || "—";



  }



  return "No ward assigned";



}



function getInitials(nurse: Nurse): string {



  const first = nurse.firstName?.charAt(0) || "";



  const last = nurse.lastName?.charAt(0) || "";



  return `${first}${last}`.toUpperCase() || "N";



}



/* ----------------------------------



   Profile Image URL



\---------------------------------- */



function getBackendOrigin(): string {
  try {
    return new URL(API_URL).origin;
  } catch {
    return "";
  }
}

function getNurseImageUrl(profileImage?: string | null): string {
  if (!profileImage?.trim()) return "";
  const value = profileImage.trim().replace(/\\/g, "/");
  if (/^https?:\/\//i.test(value)) return value;
  const origin = getBackendOrigin();
  if (!origin) return "";
  const cleanPath = value.replace(/^\/+/, "").replace(/^backend\//i, "");
  return `${origin}/${cleanPath}`;
}

function NurseAvatar({



  nurse,



  size = "md",



}: {



  nurse: Nurse;



  size?: "md" | "lg";



}) {



  const [imageFailed, setImageFailed] = useState(false);



  const imageUrl = getNurseImageUrl(nurse.profileImage);



  useEffect(() => {



    setImageFailed(false);



  }, [imageUrl]);



  const dimensions =



    size === "lg" ? "h-24 w-24 text-2xl" : "h-10 w-10 text-sm";



  return (



    <div



      className={`flex ${dimensions} shrink-0 items-center justify-center overflow-hidden rounded-xl bg-emerald-50 font-bold text-emerald-700`}



    >



      {imageUrl && !imageFailed ? (



        <img



          src={imageUrl}



          alt={`${nurse.firstName} ${nurse.lastName}`}



          className="h-full w-full object-cover"



          loading="lazy"



          onError={() => setImageFailed(true)}



        />



      ) : (



        getInitials(nurse)



      )}



    </div>



  );



}



function formatLabel(value?: string): string {



  if (!value) return "—";



  return value



    .toLowerCase()



    .split("_")



    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))



    .join(" ");



}



/* ----------------------------------



   Nurses Page



\---------------------------------- */



type NurseCredentials = {
  username: string;
  password: string;
  userId?: string;
};

export default function NursesPage() {



  const [nurses, setNurses] = useState<Nurse[]>([]);



  const [loading, setLoading] = useState(true);



  const [error, setError] = useState("");



  const [search, setSearch] = useState("");



  const [status, setStatus] = useState<NurseStatus | "">("");



  const [shift, setShift] = useState<NurseShift | "">("");



  const [page, setPage] = useState(1);



  const [totalPages, setTotalPages] = useState(1);



  const [total, setTotal] = useState(0);



  const [formOpen, setFormOpen] = useState(false);



  const [selected, setSelected] = useState<Nurse | null>(null);



  const [viewing, setViewing] = useState<Nurse | null>(null);
  const [credentials, setCredentials] = useState<NurseCredentials | null>(null);



  /* ----------------------------------



     Load Nurses



  ---------------------------------- */



  const loadNurses = useCallback(async () => {



    try {



      setLoading(true);



      setError("");



      const result = await getNurses({



        page,



        limit: 10,



        search: search.trim(),



        status,



        shift,



      });



      setNurses(result.nurses || []);



      setTotalPages(



        Math.max(1, result.pagination?.totalPages || 1)



      );



      setTotal(



        result.pagination?.total ??



        result.nurses?.length ??



        0



      );



    } catch (err) {



      setNurses([]);



      setTotal(0);



      setTotalPages(1);



      setError(



        err instanceof Error



          ? err.message



          : "Unable to load nurses. Please try again."



      );



    } finally {



      setLoading(false);



    }



  }, [page, search, status, shift]);



  useEffect(() => {



    loadNurses();



  }, [loadNurses]);



  /* ----------------------------------



     Search and Filters



  ---------------------------------- */



  function handleSearch(value: string) {



    setPage(1);



    setSearch(value);



  }



  function handleStatusChange(value: string) {



    setPage(1);



    setStatus(value as NurseStatus | "");



  }



  function handleShiftChange(value: string) {



    setPage(1);



    setShift(value as NurseShift | "");



  }



  function clearFilters() {



    setSearch("");



    setStatus("");



    setShift("");



    setPage(1);



  }



  /* ----------------------------------



     Create Nurse



  ---------------------------------- */



  function openCreate() {



    setSelected(null);



    setFormOpen(true);



  }



  /* ----------------------------------



     Edit Nurse



  ---------------------------------- */



  function openEdit(nurse: Nurse) {



    setSelected(nurse);



    setFormOpen(true);



  }



  /* ----------------------------------



     Deactivate Nurse



  ---------------------------------- */



  async function handleDelete(nurse: Nurse) {



    const confirmed = window.confirm(



      `Are you sure you want to deactivate ${nurse.firstName} ${nurse.lastName}?`



    );



    if (!confirmed) return;



    try {



      setError("");



      await deleteNurse(nurse._id);



      // If the current page has only one record,



      // move to the previous page after deactivation.



      if (nurses.length === 1 && page > 1) {



        setPage((currentPage) => currentPage - 1);



      } else {



        await loadNurses();



      }



    } catch (err) {



      setError(



        err instanceof Error



          ? err.message



          : "Unable to deactivate nurse."



      );



    }



  }



  /* ----------------------------------



     Form Saved



  ---------------------------------- */



  function handleFormSaved(
    result?: CreateNurseResponse | UpdateNurseResponse,
  ) {
    const wasCreating = selected === null;
    setFormOpen(false);
    setSelected(null);

    if (wasCreating && result && "credentials" in result && result.credentials) {
      const received = result.credentials as NurseCredentials;
      if (received.username && received.password) {
        setCredentials(received);
      }
    }

    void loadNurses();
  }



  /* ----------------------------------



     Statistics



  ---------------------------------- */



  const activeCount = nurses.filter(



    (nurse) => nurse.status === "ACTIVE"



  ).length;



  const leaveCount = nurses.filter(



    (nurse) => nurse.status === "ON_LEAVE"



  ).length;



  /* ----------------------------------



     UI



  ---------------------------------- */



  return (



    <main className="min-h-screen bg-slate-50/70 p-4 md:p-7">



      <div className="mx-auto max-w-7xl">



        {/* Header */}



        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">



          <div>



            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">



              People Management



            </p>



            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">



              Nurses



            </h1>



            <p className="mt-1 text-sm text-slate-500">



              Manage nursing professionals, shifts and ward assignments.



            </p>



          </div>



          <button



            type="button"



            onClick={openCreate}



            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"



          >



            <span className="text-lg leading-none">+</span>



            Add Nurse



          </button>



        </div>



        {/* Statistics */}



        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">



          <Stat



            title="Total Nurses"



            value={total}



            hint="Matching records"



          />



          <Stat



            title="Active on This Page"



            value={activeCount}



            hint="Currently active"



          />



          <Stat



            title="On Leave on This Page"



            value={leaveCount}



            hint="Leave status"



          />



        </div>



        {/* Nurses Table */}



        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">



          {/* Filters */}



          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center">



            <div className="relative min-w-0 flex-1">



              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">



                ⌕



              </span>



              <input



                type="text"



                value={search}



                onChange={(event) =>



                  handleSearch(event.target.value)



                }



                placeholder="Search nurse name, ID, phone..."



                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"



              />



            </div>



            <select



              value={status}



              onChange={(event) =>



                handleStatusChange(event.target.value)



              }



              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"



            >



              <option value="">All Status</option>



              <option value="ACTIVE">Active</option>



              <option value="INACTIVE">Inactive</option>



              <option value="ON_LEAVE">On Leave</option>



            </select>



            <select



              value={shift}



              onChange={(event) =>



                handleShiftChange(event.target.value)



              }



              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"



            >



              <option value="">All Shifts</option>



              <option value="MORNING">Morning</option>



              <option value="EVENING">Evening</option>



              <option value="NIGHT">Night</option>



              <option value="ROTATIONAL">Rotational</option>



            </select>



            <button



              type="button"



              onClick={clearFilters}



              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"



            >



              Clear



            </button>



          </div>



          {/* Error */}



          {error && (



            <div



              role="alert"



              className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"



            >



              {error}



            </div>



          )}



          {/* Table */}



          <div className="overflow-x-auto">



            <table className="w-full min-w-[900px] text-left">



              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">



                <tr>



                  <th className="px-5 py-3.5 font-semibold">



                    Nurse



                  </th>



                  <th className="px-5 py-3.5 font-semibold">



                    Registration / Nurse ID



                  </th>



                  <th className="px-5 py-3.5 font-semibold">



                    Department & Ward



                  </th>



                  <th className="px-5 py-3.5 font-semibold">



                    Shift



                  </th>



                  <th className="px-5 py-3.5 font-semibold">



                    Experience



                  </th>



                  <th className="px-5 py-3.5 font-semibold">



                    Status



                  </th>



                  <th className="px-5 py-3.5 text-right font-semibold">



                    Actions



                  </th>



                </tr>



              </thead>



              <tbody className="divide-y divide-slate-100">



                {loading ? (



                  <tr>



                    <td



                      colSpan={7}



                      className="px-5 py-14 text-center text-sm text-slate-500"



                    >



                      Loading nurses...



                    </td>



                  </tr>



                ) : nurses.length === 0 ? (



                  <tr>



                    <td colSpan={7} className="px-5 py-14 text-center">



                      <div className="text-sm font-semibold text-slate-700">



                        No nurses found



                      </div>



                      <p className="mt-1 text-xs text-slate-400">



                        Add a nurse or change your search filters.



                      </p>



                    </td>



                  </tr>



                ) : (



                  nurses.map((nurse) => (



                    <tr



                      key={nurse._id}



                      className="transition hover:bg-slate-50/80"



                    >



                      {/* Nurse */}



                      <td className="px-5 py-4">



                        <div className="flex items-center gap-3">



                          <NurseAvatar nurse={nurse} />



                          <div>



                            <div className="font-semibold text-slate-800">



                              {nurse.firstName} {nurse.lastName}



                            </div>



                            <div className="mt-0.5 text-xs text-slate-500">



                              {nurse.phone || "No phone"}



                            </div>



                          </div>



                        </div>



                      </td>



                      {/* Registration */}



                      <td className="px-5 py-4">



                        <div className="text-sm font-medium text-slate-700">



                          {nurse.registrationNumber || "—"}



                        </div>



                        <div className="mt-0.5 text-xs text-slate-400">



                          {nurse.nurseId || "—"}



                        </div>



                      </td>



                      {/* Department and Ward */}



                      <td className="px-5 py-4">



                        <div className="text-sm text-slate-700">



                          {getDepartmentName(nurse)}



                        </div>



                        <div className="mt-0.5 text-xs text-slate-400">



                          {getWardName(nurse)}



                        </div>



                      </td>



                      {/* Shift */}



                      <td className="px-5 py-4 text-sm text-slate-600">



                        {shiftLabel[nurse.shift] || nurse.shift || "—"}



                      </td>



                      {/* Experience */}



                      <td className="px-5 py-4 text-sm text-slate-600">



                        {nurse.experienceYears ?? 0} years



                      </td>



                      {/* Status */}



                      <td className="px-5 py-4">



                        <span



                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[nurse.status] ||



                            statusStyles.INACTIVE



                            }`}



                        >



                          {formatLabel(nurse.status)}



                        </span>



                      </td>



                      {/* Actions */}



                      <td className="px-5 py-4">



                        <div className="flex justify-end gap-1.5">



                          <button



                            type="button"



                            onClick={() => setViewing(nurse)}



                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"



                          >



                            View



                          </button>



                          <button



                            type="button"



                            onClick={() => openEdit(nurse)}



                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"



                          >



                            Edit



                          </button>



                          {nurse.status === "ACTIVE" && (



                            <button



                              type="button"



                              onClick={() => handleDelete(nurse)}



                              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"



                            >



                              Deactivate



                            </button>



                          )}



                        </div>



                      </td>



                    </tr>



                  ))



                )}



              </tbody>



            </table>



          </div>



          {/* Pagination */}



          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">



            <p className="text-xs text-slate-500">



              Showing {nurses.length} records · {total} total



            </p>



            <div className="flex items-center gap-2">



              <button



                type="button"



                disabled={page <= 1 || loading}



                onClick={() => setPage((current) => current - 1)}



                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"



              >



                Previous



              </button>



              <span className="min-w-20 text-center text-xs font-medium text-slate-500">



                Page {page} of {totalPages}



              </span>



              <button



                type="button"



                disabled={page >= totalPages || loading}



                onClick={() => setPage((current) => current + 1)}



                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"



              >



                Next



              </button>



            </div>



          </div>



        </section>



      </div>



      {/* Create / Edit Nurse Form */}



      {formOpen && (



        <NurseForm



          nurse={selected}



          onClose={() => {



            setFormOpen(false);



            setSelected(null);



          }}



          onSaved={handleFormSaved}



        />



      )}



      {/* Newly Created Nurse Login Credentials */}
      {credentials && (
        <CredentialsModal
          credentials={credentials}
          onClose={() => setCredentials(null)}
        />
      )}

      {/* Nurse Details */}



      {viewing && (



        <NurseDetails



          nurse={viewing}



          onClose={() => setViewing(null)}



        />



      )}



    </main>



  );



}



/* ----------------------------------



   Statistics Card



\---------------------------------- */



function Stat({



  title,



  value,



  hint,



}: {



  title: string;



  value: number;



  hint: string;



}) {



  return (



    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">



      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">



        {title}



      </p>



      <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900">



        {value}



      </div>



      <p className="mt-1 text-xs text-slate-400">



        {hint}



      </p>



    </div>



  );



}



/* ----------------------------------



   Nurse Details Modal



\---------------------------------- */



function NurseDetails({



  nurse,



  onClose,



}: {



  nurse: Nurse;



  onClose: () => void;



}) {



  return (



    <div



      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"



      onClick={onClose}



    >



      <div



        className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"



        onClick={(event) => event.stopPropagation()}



      >



        {/* Modal Header */}



        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">



          <div>



            <h2 className="font-bold text-slate-900">



              Nurse Details



            </h2>



            <p className="text-xs text-slate-500">



              {nurse.nurseId || "—"}



            </p>



          </div>



          <button



            type="button"



            onClick={onClose}



            className="rounded-lg px-3 py-2 text-slate-500 transition hover:bg-slate-100"



          >



            ✕



          </button>



        </div>



        {/* Nurse Profile */}



        <div className="flex items-center gap-4 border-b border-slate-100 px-6 py-5">



          <NurseAvatar nurse={nurse} size="lg" />



          <div>



            <h3 className="text-lg font-bold text-slate-900">



              {nurse.firstName} {nurse.lastName}



            </h3>



            <p className="mt-1 text-sm text-slate-500">



              {nurse.specialization || "Nursing Professional"}



            </p>



            <p className="mt-1 text-xs text-slate-400">



              {nurse.phone || "No phone number"}



            </p>



          </div>



        </div>



        {/* Modal Body */}



        <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">



          <Detail



            label="Name"



            value={`${nurse.firstName} ${nurse.lastName}`}



          />



          <Detail



            label="Registration No."



            value={nurse.registrationNumber || "—"}



          />



          <Detail



            label="Phone"



            value={nurse.phone || "—"}



          />



          <Detail



            label="Email"



            value={nurse.email || "—"}



          />



          <Detail



            label="Gender"



            value={formatLabel(nurse.gender)}



          />



          <Detail



            label="Qualifications"



            value={nurse.qualification?.join(", ") || "—"}



          />



          <Detail



            label="Specialization"



            value={nurse.specialization || "—"}



          />



          <Detail



            label="Experience"



            value={`${nurse.experienceYears ?? 0} years`}



          />



          <Detail



            label="Department"



            value={getDepartmentName(nurse)}



          />



          <Detail



            label="Ward"



            value={getWardName(nurse)}



          />



          <Detail



            label="Shift"



            value={shiftLabel[nurse.shift] || nurse.shift || "—"}



          />



          <Detail



            label="Employment"



            value={formatLabel(nurse.employmentType)}



          />



          <Detail



            label="Status"



            value={formatLabel(nurse.status)}



          />



          <Detail



            label="Address"



            value={



              [



                nurse.address,



                nurse.city,



                nurse.state,



                nurse.pincode,



              ]



                .filter(Boolean)



                .join(", ") || "—"



            }



          />



        </div>



        {/* Modal Footer */}



        <div className="border-t border-slate-100 px-6 py-4 text-right">



          <button



            type="button"



            onClick={onClose}



            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"



          >



            Close



          </button>



        </div>



      </div>



    </div>



  );



}



/* ----------------------------------



   Detail Item



\---------------------------------- */



function Detail({



  label,



  value,



}: {



  label: string;



  value: string;



}) {



  return (



    <div>



      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">



        {label}



      </p>



      <p className="mt-1 break-words text-sm font-medium text-slate-700">



        {value}



      </p>



    </div>



  );



}


/* ----------------------------------
   Credentials Modal
---------------------------------- */

function CredentialsModal({
  credentials,
  onClose,
}: {
  credentials: NurseCredentials;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const value = `Username: ${credentials.username}\nPassword: ${credentials.password}`;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="nurse-credentials-title"
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="bg-emerald-600 px-6 py-5 text-white">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-2xl">
            ✓
          </div>
          <h2 id="nurse-credentials-title" className="text-xl font-bold">
            Nurse Created Successfully
          </h2>
          <p className="mt-1 text-sm text-emerald-50">
            Save these login credentials. The temporary password is shown only once.
          </p>
        </div>

        <div className="space-y-4 p-6">
          <CredentialField label="Username / Email" value={credentials.username} />
          <CredentialField label="Temporary Password" value={credentials.password} />
          {credentials.userId && (
            <CredentialField label="User ID" value={credentials.userId} />
          )}

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
            The nurse must change the temporary password after the first login.
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              {copied ? "Copied!" : "Copy Credentials"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CredentialField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <div className="break-all rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 font-mono text-sm text-slate-800">
        {value}
      </div>
    </div>
  );
}
