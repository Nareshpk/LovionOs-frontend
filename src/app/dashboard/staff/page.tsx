

"use client";



import { useCallback, useEffect, useState } from "react";







import {

  deleteStaff,

  getStaff,

  type Staff,

  type StaffStatus,

  type StaffShift,

  type StaffEmploymentType,

} from "@/lib/hospital-staff-api";



import { API_URL } from "@/lib/api";
import StaffForm from "@/components/hospital/staffForm";



// --------------------------------------------------

// Status Styles

// --------------------------------------------------



const statusStyles: Record<StaffStatus, string> = {

  ACTIVE: "bg-emerald-50 text-emerald-700",

  INACTIVE: "bg-slate-100 text-slate-600",

  ON_LEAVE: "bg-amber-50 text-amber-700",

  RESIGNED: "bg-blue-50 text-blue-700",

  TERMINATED: "bg-rose-50 text-rose-700",

};



const shiftLabels: Record<StaffShift, string> = {

  MORNING: "Morning",

  EVENING: "Evening",

  NIGHT: "Night",

  ROTATIONAL: "Rotational",

};



// --------------------------------------------------

// Image URL Helper

// --------------------------------------------------

function getStaffImageUrl(image?: string): string {
  if (!image) return "";

  // Keep absolute URLs unchanged.
  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  // API_URL normally ends with /api. The Express static route is /uploads/staff.
  const baseUrl = API_URL.replace(/\/api\/?$/, "");
  const fileName = image.split("/").pop();

  return fileName ? `${baseUrl}/uploads/staff/${fileName}` : "";
}

// --------------------------------------------------

// Staff Avatar Component

// --------------------------------------------------



function StaffAvatar({

  staff,

  size = "md",

}: {

  staff: Staff;

  size?: "sm" | "md" | "lg";

}) {

  const [imageError, setImageError] = useState(false);



  const imageUrl = getStaffImageUrl(staff.profileImage);



  const sizeClass =

    size === "lg"

      ? "h-20 w-20 text-xl"

      : size === "sm"

        ? "h-9 w-9 text-xs"

        : "h-11 w-11 text-sm";



  const initials = `${staff.firstName?.[0] || ""}${staff.lastName?.[0] || ""

    }`;



  return (

    <div

      className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-emerald-50 font-bold text-emerald-700`}

    >

      {imageUrl && !imageError ? (

        <img

          src={imageUrl}

          alt={`${staff.firstName} ${staff.lastName}`}

          className="h-full w-full object-cover"

          onError={() => setImageError(true)}

        />

      ) : (

        <span>{initials || "ST"}</span>

      )}

    </div>

  );

}



// --------------------------------------------------

// Main Staff Page

// --------------------------------------------------



export default function StaffPage() {

  const [staff, setStaff] = useState<Staff[]>([]);



  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");



  const [search, setSearch] = useState("");



  const [status, setStatus] = useState<StaffStatus | "">("");



  const [employmentType, setEmploymentType] =

    useState<StaffEmploymentType | "">("");



  const [shift, setShift] = useState<StaffShift | "">("");



  const [page, setPage] = useState(1);



  const [totalPages, setTotalPages] = useState(1);

  const [total, setTotal] = useState(0);



  const [formOpen, setFormOpen] = useState(false);



  const [selected, setSelected] = useState<Staff | null>(null);



  const [viewing, setViewing] = useState<Staff | null>(null);



  // --------------------------------------------------

  // Load Staff

  // --------------------------------------------------



  const loadStaff = useCallback(async () => {

    setLoading(true);

    setError("");



    try {

      const result = await getStaff({

        page,

        limit: 10,

        search,

        status,

        employmentType,

        shift,

      });



      setStaff(result.staff || []);



      setTotalPages(result.pagination?.totalPages || 1);



      setTotal(

        result.pagination?.total ??

        result.staff?.length ??

        0

      );

    } catch (err) {

      setError(

        err instanceof Error

          ? err.message

          : "Unable to load employees"

      );

    } finally {

      setLoading(false);

    }

  }, [page, search, status, employmentType, shift]);



  useEffect(() => {

    loadStaff();

  }, [loadStaff]);



  // --------------------------------------------------

  // Deactivate Staff

  // --------------------------------------------------



  async function deactivate(item: Staff) {

    const confirmed = window.confirm(

      `Deactivate ${item.firstName} ${item.lastName}?`

    );



    if (!confirmed) return;



    try {

      await deleteStaff(item._id);

      await loadStaff();

    } catch (err) {

      setError(

        err instanceof Error

          ? err.message

          : "Unable to deactivate employee"

      );

    }

  }



  // --------------------------------------------------

  // Open Create / Edit

  // --------------------------------------------------



  function openCreate() {

    setSelected(null);

    setFormOpen(true);

  }



  function openEdit(item: Staff) {

    setSelected(item);

    setFormOpen(true);

  }



  const activeOnPage = staff.filter(

    (item) => item.status === "ACTIVE"

  ).length;



  // --------------------------------------------------

  // Render

  // --------------------------------------------------



  return (

    <main className="min-h-screen bg-slate-50/70 p-4 md:p-7">

      <div className="mx-auto max-w-7xl">



        {/* Page Header */}

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">



          <div>

            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">

              People Management

            </p>



            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">

              Staff & Employees

            </h1>



            <p className="mt-1 text-sm text-slate-500">

              Manage hospital employees, departments and employment details.

            </p>

          </div>



          <button

            onClick={openCreate}

            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"

          >

            <span className="text-lg leading-none">+</span>

            Add Employee

          </button>



        </div>



        {/* Statistics */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">



          <Stat

            title="Total Employees"

            value={total}

            hint="Matching records"

          />



          <Stat

            title="Active on This Page"

            value={activeOnPage}

            hint="Currently active"

          />



          <Stat

            title="Other Statuses"

            value={staff.length - activeOnPage}

            hint="Inactive, leave or separated"

          />



        </div>



        {/* Staff Table */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">



          {/* Filters */}

          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">



            <div className="relative min-w-0 flex-1">



              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">

                ⌕

              </span>



              <input

                value={search}

                onChange={(e) => {

                  setPage(1);

                  setSearch(e.target.value);

                }}

                placeholder="Search employee, code, phone, designation..."

                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"

              />



            </div>



            <select

              value={status}

              onChange={(e) => {

                setPage(1);

                setStatus(e.target.value as StaffStatus | "");

              }}

              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"

            >

              <option value="">All Status</option>

              <option value="ACTIVE">Active</option>

              <option value="INACTIVE">Inactive</option>

              <option value="ON_LEAVE">On Leave</option>

              <option value="RESIGNED">Resigned</option>

              <option value="TERMINATED">Terminated</option>

            </select>



            <select

              value={employmentType}

              onChange={(e) => {

                setPage(1);

                setEmploymentType(

                  e.target.value as StaffEmploymentType | ""

                );

              }}

              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"

            >

              <option value="">All Employment</option>

              <option value="FULL_TIME">Full Time</option>

              <option value="PART_TIME">Part Time</option>

              <option value="CONTRACT">Contract</option>

              <option value="TEMPORARY">Temporary</option>

            </select>



            <select

              value={shift}

              onChange={(e) => {

                setPage(1);

                setShift(e.target.value as StaffShift | "");

              }}

              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"

            >

              <option value="">All Shifts</option>

              <option value="MORNING">Morning</option>

              <option value="EVENING">Evening</option>

              <option value="NIGHT">Night</option>

              <option value="ROTATIONAL">Rotational</option>

            </select>



            <button

              onClick={() => {

                setSearch("");

                setStatus("");

                setEmploymentType("");

                setShift("");

                setPage(1);

              }}

              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"

            >

              Clear

            </button>



          </div>



          {/* Error */}

          {error && (

            <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">

              {error}

            </div>

          )}



          {/* Table */}

          <div className="overflow-x-auto">



            <table className="w-full min-w-[950px] text-left">



              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">



                <tr>

                  <th className="px-5 py-3.5 font-semibold">

                    Employee

                  </th>



                  <th className="px-5 py-3.5 font-semibold">

                    Employee ID / Code

                  </th>



                  <th className="px-5 py-3.5 font-semibold">

                    Designation

                  </th>



                  <th className="px-5 py-3.5 font-semibold">

                    Department

                  </th>



                  <th className="px-5 py-3.5 font-semibold">

                    Employment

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

                      Loading employees...

                    </td>

                  </tr>

                ) : staff.length === 0 ? (

                  <tr>

                    <td

                      colSpan={7}

                      className="px-5 py-14 text-center"

                    >

                      <div className="text-sm font-semibold text-slate-700">

                        No employees found

                      </div>



                      <p className="mt-1 text-xs text-slate-400">

                        Add an employee or change your search filters.

                      </p>

                    </td>

                  </tr>

                ) : (

                  staff.map((item) => (

                    <tr

                      key={item._id}

                      className="transition hover:bg-slate-50/80"

                    >



                      {/* Employee + Profile Image */}

                      <td className="px-5 py-4">



                        <div className="flex items-center gap-3">



                          <StaffAvatar staff={item} />



                          <div>

                            <div className="font-semibold text-slate-800">

                              {item.firstName} {item.lastName}

                            </div>



                            <div className="mt-0.5 text-xs text-slate-500">

                              {item.phone}

                            </div>

                          </div>



                        </div>



                      </td>



                      {/* Employee ID */}

                      <td className="px-5 py-4">



                        <div className="text-sm font-medium text-slate-700">

                          {item.employeeId || "—"}

                        </div>



                        <div className="mt-0.5 text-xs text-slate-400">

                          {item.employeeCode}

                        </div>



                      </td>



                      {/* Designation */}

                      <td className="px-5 py-4 text-sm text-slate-700">

                        {item.designation}

                      </td>



                      {/* Department */}

                      <td className="px-5 py-4 text-sm text-slate-600">

                        {typeof item.departmentId === "object"

                          ? item.departmentId?.departmentName || "—"

                          : "—"}

                      </td>



                      {/* Employment */}

                      <td className="px-5 py-4">



                        <div className="text-sm text-slate-700">

                          {item.employmentType.replace("_", " ")}

                        </div>



                        <div className="mt-0.5 text-xs text-slate-400">

                          {shiftLabels[item.shift] || item.shift || "—"}

                        </div>



                      </td>



                      {/* Status */}

                      <td className="px-5 py-4">



                        <span

                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[item.status] ||

                            statusStyles.INACTIVE

                            }`}

                        >

                          {item.status.replace("_", " ")}

                        </span>



                      </td>



                      {/* Actions */}

                      <td className="px-5 py-4">



                        <div className="flex justify-end gap-1.5">



                          <button

                            onClick={() => setViewing(item)}

                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"

                          >

                            View

                          </button>



                          <button

                            onClick={() => openEdit(item)}

                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"

                          >

                            Edit

                          </button>



                          <button

                            onClick={() => deactivate(item)}

                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"

                          >

                            Deactivate

                          </button>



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

              Showing {staff.length} records · {total} total

            </p>



            <div className="flex items-center gap-2">



              <button

                disabled={page <= 1 || loading}

                onClick={() => setPage((p) => p - 1)}

                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40"

              >

                Previous

              </button>



              <span className="min-w-20 text-center text-xs font-medium text-slate-500">

                Page {page} of {totalPages}

              </span>



              <button

                disabled={page >= totalPages || loading}

                onClick={() => setPage((p) => p + 1)}

                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40"

              >

                Next

              </button>



            </div>



          </div>



        </section>



      </div>



      {/* Add / Edit Staff Form */}

      {formOpen && (

        <StaffForm

          staff={selected}

          onClose={() => setFormOpen(false)}

          onSaved={() => {

            setFormOpen(false);

            loadStaff();

          }}

        />

      )}



      {/* Staff Details */}

      {viewing && (

        <StaffDetails

          staff={viewing}

          onClose={() => setViewing(null)}

        />

      )}



    </main>

  );

}



// --------------------------------------------------

// Statistics Card

// --------------------------------------------------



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



// --------------------------------------------------

// Staff Details Modal

// --------------------------------------------------



function StaffDetails({

  staff,

  onClose,

}: {

  staff: Staff;

  onClose: () => void;

}) {

  const department =

    typeof staff.departmentId === "object"

      ? staff.departmentId?.departmentName || "—"

      : "—";



  const details: [string, string][] = [

    ["Employee ID", staff.employeeId || "—"],

    ["Employee Code", staff.employeeCode || "—"],

    ["Name", `${staff.firstName} ${staff.lastName}`],

    ["Gender", staff.gender],

    ["Phone", staff.phone],

    ["Alternate Phone", staff.alternatePhone || "—"],

    ["Email", staff.email || "—"],

    ["Designation", staff.designation],

    ["Department", department],

    [

      "Qualifications",

      staff.qualification?.join(", ") || "—",

    ],

    [

      "Employment Type",

      staff.employmentType.replace("_", " "),

    ],

    ["Shift", shiftLabels[staff.shift] || staff.shift || "—"],

    [

      "Salary",

      staff.salary === undefined

        ? "—"

        : `₹${staff.salary.toLocaleString("en-IN")}`,

    ],

    [

      "Joining Date",

      staff.joiningDate

        ? new Date(staff.joiningDate).toLocaleDateString("en-IN")

        : "—",

    ],

    ["Status", staff.status.replace("_", " ")],

    [

      "Address",

      [

        staff.address,

        staff.city,

        staff.state,

        staff.pincode,

      ]

        .filter(Boolean)

        .join(", ") || "—",

    ],

    [

      "Login Access",

      staff.hasLoginAccess ? "Enabled" : "Disabled",

    ],

    [

      "Login Role",

      staff.loginRole || "—",

    ],

  ];



  return (

    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">



      <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">



        {/* Header */}

        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">



          <div>

            <h2 className="font-bold text-slate-900">

              Employee Details

            </h2>



            <p className="text-xs text-slate-500">

              {staff.employeeId || staff.employeeCode}

            </p>

          </div>



          <button

            onClick={onClose}

            className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100"

          >

            ✕

          </button>



        </div>



        {/* Profile Header */}

        <div className="flex items-center gap-4 border-b border-slate-100 p-6">



          <StaffAvatar staff={staff} size="lg" />



          <div>

            <h3 className="text-lg font-bold text-slate-900">

              {staff.firstName} {staff.lastName}

            </h3>



            <p className="text-sm text-slate-500">

              {staff.designation}

            </p>



            <p className="text-xs text-slate-400">

              {staff.departmentId &&

                typeof staff.departmentId === "object"

                ? staff.departmentId.departmentName

                : "Department not assigned"}

            </p>



          </div>



        </div>



        {/* Details */}

        <div className="grid max-h-[55vh] grid-cols-1 gap-4 overflow-y-auto p-6 sm:grid-cols-2">



          {details.map(([label, value]) => (

            <div key={label}>



              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">

                {label}

              </p>



              <p className="mt-1 break-words text-sm font-medium text-slate-700">

                {value}

              </p>



            </div>

          ))}



        </div>



        {/* Footer */}

        <div className="border-t border-slate-100 px-6 py-4 text-right">



          <button

            onClick={onClose}

            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"

          >

            Close

          </button>



        </div>



      </div>



    </div>

  );

}
