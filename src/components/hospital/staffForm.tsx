

"use client";



import {

  useEffect,

  useRef,

  useState,

  type FormEvent,

  type ReactNode,

} from "react";



import type {

  Staff,

  StaffGender,

  StaffEmploymentType,

  StaffShift,

  StaffStatus,

  StaffPayload,

  StaffLoginRole,

} from "@/lib/hospital-staff-api";



import {

  createStaff,

  updateStaff,

  uploadStaffProfile,

  removeStaffProfile,

} from "@/lib/hospital-staff-api";



import { getDepartments } from "@/lib/hospital-department-api";
import { rolesPermissionsApi } from "@/lib/roles-permissions-api";

import { API_URL } from "@/lib/api";



type DepartmentOption = {

  _id: string;

  departmentName: string;

};



interface Props {

  staff?: Staff | null;

  onClose: () => void;

  onSaved: () => void;

}



const inputClass =

  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50";



const labelClass =

  "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500";



const MAX_IMAGE_SIZE = 2 * 1024 * 1024;



const IMAGE_TYPES = [

  "image/jpeg",

  "image/png",

  "image/webp",

];



function departmentValue(

  value: Staff["departmentId"] | undefined

) {

  return typeof value === "string"

    ? value

    : value?._id || "";

}



function roleValue(value: Staff["roleId"] | undefined) {
  return typeof value === "string" ? value : value?._id || "";
}

function dateValue(value?: string) {

  if (!value) return "";



  const date = new Date(value);



  return Number.isNaN(date.getTime())

    ? ""

    : date.toISOString().slice(0, 10);

}



function photoUrl(value?: string) {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  const baseUrl = API_URL.replace(/\/api\/?$/, "");
  const fileName = value.split("/").pop();
  return `${baseUrl}/uploads/staff/${fileName}`;
}



export default function StaffForm({

  staff,

  onClose,

  onSaved,

}: Props) {

  const [step, setStep] = useState(1);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [credentials, setCredentials] = useState({
    username: staff?.email || "",
    password: "",
    confirmPassword: "",
  });
  const [credentialError, setCredentialError] = useState("");




  const [departments, setDepartments] = useState<

    DepartmentOption[]

  >([]);

  const [availableRoles, setAvailableRoles] = useState<
    Array<{
      _id: string;
      name: string;
      status: "active" | "inactive";
      departmentId: string | { _id: string; departmentName?: string; name?: string };
      permissions?: string[];
    }>
  >([]);

  const [rolesLoading, setRolesLoading] = useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");



  const [profileFile, setProfileFile] =

    useState<File | null>(null);



  const [removePhoto, setRemovePhoto] = useState(false);



  const [preview, setPreview] = useState(

    staff?.profileImage

      ? photoUrl(staff.profileImage)

      : ""

  );



  const fileRef = useRef<HTMLInputElement>(null);



  const [form, setForm] = useState({

    employeeCode: staff?.employeeCode || "",

    firstName: staff?.firstName || "",

    lastName: staff?.lastName || "",



    gender: (staff?.gender || "MALE") as StaffGender,

    dateOfBirth: dateValue(staff?.dateOfBirth),



    email: staff?.email || "",

    phone: staff?.phone || "",

    alternatePhone: staff?.alternatePhone || "",



    qualification:

      staff?.qualification?.join(", ") || "",



    designation: staff?.designation || "",

    departmentId: departmentValue(staff?.departmentId),

    roleId: roleValue(staff?.roleId),

    joiningDate: dateValue(staff?.joiningDate),



    employmentType: (staff?.employmentType ||

      "FULL_TIME") as StaffEmploymentType,



    shift: (staff?.shift || "MORNING") as StaffShift,



    salary:

      staff?.salary == null

        ? ""

        : String(staff.salary),



    address: staff?.address || "",

    city: staff?.city || "",

    state: staff?.state || "",

    pincode: staff?.pincode || "",



    status: (staff?.status ||

      "ACTIVE") as StaffStatus,



    hasLoginAccess: staff?.hasLoginAccess || false,



    loginRole: (staff?.loginRole ||

      "GENERAL_STAFF") as StaffLoginRole,

  });



  // Load departments

  useEffect(() => {

    let active = true;



    getDepartments({ page: 1, limit: 200 })

      .then((result) => {

        if (active) {

          setDepartments(result.departments || []);

        }

      })

      .catch((e) => {

        if (active) {

          setError(

            e instanceof Error

              ? e.message

              : "Unable to load departments"

          );

        }

      });



    return () => {

      active = false;

    };

  }, []);



  // Load active custom roles for the selected department.
  useEffect(() => {
    let active = true;

    if (!form.hasLoginAccess) {
      setAvailableRoles([]);
      return;
    }

    setRolesLoading(true);

    rolesPermissionsApi
      .getRoles()
      .then((result) => {
        if (!active) return;

        const departmentRoles = (result || []).filter((role: any) => {
          if (role.status !== "active") return false;

          const roleDepartmentId =
            typeof role.departmentId === "string"
              ? role.departmentId
              : role.departmentId?._id;

          // A role must belong to the currently selected department.
          return Boolean(form.departmentId) &&
            roleDepartmentId === form.departmentId;
        });

        setAvailableRoles(departmentRoles);
      })
      .catch((e) => {
        if (active) {
          setAvailableRoles([]);
          setError(
            e instanceof Error
              ? e.message
              : "Unable to load custom roles."
          );
        }
      })
      .finally(() => {
        if (active) setRolesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [form.hasLoginAccess, form.departmentId]);

  // Profile image preview

  useEffect(() => {

    if (!profileFile) return;



    const url = URL.createObjectURL(profileFile);



    setPreview(url);



    return () => URL.revokeObjectURL(url);

  }, [profileFile]);



  function change<K extends keyof typeof form>(

    key: K,

    value: (typeof form)[K]

  ) {

    setForm((old) => ({

      ...old,

      [key]: value,

    }));

  }



  // Select profile photo

  function choosePhoto(file?: File) {

    if (!file) return;



    setError("");



    if (!IMAGE_TYPES.includes(file.type)) {

      setError("Select a JPG, PNG or WEBP image.");

      return;

    }



    if (file.size > MAX_IMAGE_SIZE) {

      setError("Image size must not exceed 2 MB.");

      return;

    }



    setProfileFile(file);

    setRemovePhoto(false);

  }



  // Remove profile photo

  function clearPhoto() {

    setProfileFile(null);

    setPreview("");

    setRemovePhoto(Boolean(staff?.profileImage));



    if (fileRef.current) {

      fileRef.current.value = "";

    }

  }



  // Step 1 validation

  function handleNext() {

    setError("");



    if (!form.firstName.trim()) {

      setError("Please enter first name.");

      return;

    }



    if (!form.lastName.trim()) {

      setError("Please enter last name.");

      return;

    }



    if (!form.employeeCode.trim()) {

      setError("Please enter employee code.");

      return;

    }



    if (!form.phone.trim()) {

      setError("Please enter phone number.");

      return;

    }



    setStep(2);

  }



  // Previous step

  function handlePrevious() {

    setError("");

    setStep(1);

  }



  // Final save

  async function submit(

    event: FormEvent<HTMLFormElement>

  ) {

    event.preventDefault();



    if (step !== 2) return;



    setError("");



    if (!form.designation.trim()) {

      setError("Please enter designation.");

      return;

    }

    if (form.hasLoginAccess && !form.departmentId) {
      setError("Please select a department before assigning a role.");
      return;
    }

    if (form.hasLoginAccess && !form.roleId) {
      setError("Please select a custom role.");
      return;
    }

    if (
      form.hasLoginAccess &&
      !availableRoles.some((role) => role._id === form.roleId)
    ) {
      setError("Selected role is not active for the chosen department.");
      return;
    }

    if (form.hasLoginAccess && !credentials.username.trim()) {
      setError("Please enter login username/email.");
      return;
    }

    if (form.hasLoginAccess && !staff && credentials.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (
      form.hasLoginAccess &&
      credentials.password &&
      credentials.password.length < 8
    ) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (
      form.hasLoginAccess &&
      credentials.password !== credentials.confirmPassword
    ) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);



    const payload: StaffPayload = {

      employeeCode: form.employeeCode.trim(),



      firstName: form.firstName.trim(),

      lastName: form.lastName.trim(),



      gender: form.gender,

      dateOfBirth: form.dateOfBirth || undefined,



      email: form.email.trim() || undefined,

      phone: form.phone.trim(),

      alternatePhone:

        form.alternatePhone.trim() || undefined,



      qualification: form.qualification

        .split(",")

        .map((x) => x.trim())

        .filter(Boolean),



      designation: form.designation.trim(),



      departmentId:

        form.departmentId || undefined,

      roleId: form.hasLoginAccess
        ? form.roleId || undefined
        : undefined,

      joiningDate: form.joiningDate || undefined,



      employmentType: form.employmentType,

      shift: form.shift,



      salary:

        form.salary === ""

          ? undefined

          : Number(form.salary),



      address: form.address.trim() || undefined,

      city: form.city.trim() || undefined,

      state: form.state.trim() || undefined,

      pincode: form.pincode.trim() || undefined,



      status: form.status,



      hasLoginAccess: form.hasLoginAccess,



      loginRole: form.hasLoginAccess

        ? form.loginRole

        : undefined,

      credentials: form.hasLoginAccess
        ? {
          username: credentials.username.trim(),
          ...(credentials.password
            ? { password: credentials.password }
            : {}),
        }
        : undefined,

    };



    try {

      const result = staff

        ? await updateStaff(staff._id, payload)

        : await createStaff(payload);



      // Upload profile image after staff creation/update

      if (profileFile) {

        await uploadStaffProfile(

          result.staff._id,

          profileFile

        );

      } else if (removePhoto && staff?._id) {

        await removeStaffProfile(staff._id);

      }



      onSaved();

    } catch (e) {

      setError(

        e instanceof Error

          ? e.message

          : "Unable to save staff."

      );

    } finally {

      setLoading(false);

    }

  }



  return (

    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-sm">

      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">



        {/* Header */}

        <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">

          <div>

            <h2 className="text-lg font-bold text-slate-900">

              {staff ? "Edit Employee" : "Add New Employee"}

            </h2>



            <p className="mt-0.5 text-xs text-slate-500">

              Personal, employment and department information

            </p>

          </div>



          <button

            type="button"

            onClick={onClose}

            disabled={loading}

            className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"

            aria-label="Close"

          >

            ✕

          </button>

        </header>



        {/* Step Indicator */}

        <div className="border-b border-slate-100 px-6 py-4">

          <div className="flex items-center">



            <StepIndicator

              number={1}

              title="Personal Information"

              active={step === 1}

              completed={step > 1}

            />



            <div className="mx-3 h-1 flex-1 rounded-full bg-slate-200">

              <div

                className={`h-1 rounded-full bg-emerald-500 transition-all ${step === 2 ? "w-full" : "w-0"

                  }`}

              />

            </div>



            <StepIndicator

              number={2}

              title="Employment Details"

              active={step === 2}

              completed={false}

            />



          </div>

        </div>



        {/* Form */}

        <form

          onSubmit={submit}

          className="flex min-h-0 flex-1 flex-col"

        >

          <div className="flex-1 overflow-y-auto px-6 py-5">



            {error && (

              <div

                role="alert"

                className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"

              >

                {error}

              </div>

            )}



            {/* STEP 1 */}

            {step === 1 && (

              <>

                <Section title="Personal Information">



                  <Field label="First Name *">

                    <input

                      required

                      className={inputClass}

                      value={form.firstName}

                      onChange={(e) =>

                        change("firstName", e.target.value)

                      }

                      placeholder="Enter first name"

                    />

                  </Field>



                  <Field label="Last Name *">

                    <input

                      required

                      className={inputClass}

                      value={form.lastName}

                      onChange={(e) =>

                        change("lastName", e.target.value)

                      }

                      placeholder="Enter last name"

                    />

                  </Field>



                  <Field label="Employee Code *">

                    <input

                      required

                      className={inputClass}

                      value={form.employeeCode}

                      onChange={(e) =>

                        change("employeeCode", e.target.value)

                      }

                      placeholder="EMP-001"

                    />

                  </Field>



                  <Field label="Gender">

                    <select

                      className={inputClass}

                      value={form.gender}

                      onChange={(e) =>

                        change(

                          "gender",

                          e.target.value as StaffGender

                        )

                      }

                    >

                      <option value="MALE">Male</option>

                      <option value="FEMALE">Female</option>

                      <option value="OTHER">Other</option>

                    </select>

                  </Field>



                  <Field label="Date of Birth">

                    <input

                      type="date"

                      className={inputClass}

                      value={form.dateOfBirth}

                      onChange={(e) =>

                        change("dateOfBirth", e.target.value)

                      }

                    />

                  </Field>



                  <Field label="Phone *">

                    <input

                      required

                      type="tel"

                      className={inputClass}

                      value={form.phone}

                      onChange={(e) =>

                        change("phone", e.target.value)

                      }

                      placeholder="Enter phone number"

                    />

                  </Field>



                  <Field label="Alternate Phone">

                    <input

                      type="tel"

                      className={inputClass}

                      value={form.alternatePhone}

                      onChange={(e) =>

                        change("alternatePhone", e.target.value)

                      }

                    />

                  </Field>



                  <Field label="Email">

                    <input

                      type="email"

                      className={inputClass}

                      value={form.email}

                      onChange={(e) =>

                        change("email", e.target.value)

                      }

                      placeholder="example\@gmail.com"

                    />

                  </Field>



                  <Field label="Joining Date">

                    <input

                      type="date"

                      className={inputClass}

                      value={form.joiningDate}

                      onChange={(e) =>

                        change("joiningDate", e.target.value)

                      }

                    />

                  </Field>



                  <div className="md:col-span-3">

                    <Field label="Address">

                      <input

                        className={inputClass}

                        value={form.address}

                        onChange={(e) =>

                          change("address", e.target.value)

                        }

                        placeholder="Enter address"

                      />

                    </Field>

                  </div>



                  <Field label="City">

                    <input

                      className={inputClass}

                      value={form.city}

                      onChange={(e) =>

                        change("city", e.target.value)

                      }

                    />

                  </Field>



                  <Field label="State">

                    <input

                      className={inputClass}

                      value={form.state}

                      onChange={(e) =>

                        change("state", e.target.value)

                      }

                    />

                  </Field>



                  <Field label="Pincode">

                    <input

                      className={inputClass}

                      value={form.pincode}

                      onChange={(e) =>

                        change("pincode", e.target.value)

                      }

                    />

                  </Field>



                </Section>

              </>

            )}



            {/* STEP 2 */}

            {step === 2 && (

              <>

                {/* Profile Photo */}

                <Section title="Profile Photo">



                  <div className="md:col-span-3 flex flex-wrap items-center gap-4">



                    <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100">

                      {preview ? (

                        <img

                          src={preview}

                          alt="Staff profile"

                          className="h-full w-full object-cover"

                        />

                      ) : (

                        <span className="text-xs text-slate-400">

                          No photo

                        </span>

                      )}

                    </div>



                    <div className="flex flex-wrap gap-2">



                      <input

                        ref={fileRef}

                        type="file"

                        accept="image/jpeg,image/png,image/webp"

                        className="hidden"

                        onChange={(e) =>

                          choosePhoto(e.target.files?.[0])

                        }

                      />



                      <button

                        type="button"

                        onClick={() =>

                          fileRef.current?.click()

                        }

                        className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"

                      >

                        {preview ? "Change Photo" : "Upload Photo"}

                      </button>



                      {preview && (

                        <button

                          type="button"

                          onClick={clearPhoto}

                          className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600"

                        >

                          Remove

                        </button>

                      )}



                      <p className="w-full text-xs text-slate-500">

                        JPG, PNG or WEBP · Maximum 2 MB

                      </p>



                    </div>

                  </div>



                </Section>



                {/* Employment Information */}

                <Section title="Employment Information">



                  <Field label="Designation *">

                    <input

                      required

                      className={inputClass}

                      value={form.designation}

                      onChange={(e) =>

                        change("designation", e.target.value)

                      }

                      placeholder="e.g. Pharmacist"

                    />

                  </Field>



                  <Field label="Department">

                    <select

                      className={inputClass}

                      value={form.departmentId}

                      onChange={(e) => {
                        change("departmentId", e.target.value);
                        change("roleId", "");
                      }}

                    >

                      <option value="">

                        Select department

                      </option>



                      {departments.map((d) => (

                        <option key={d._id} value={d._id}>

                          {d.departmentName}

                        </option>

                      ))}

                    </select>

                  </Field>



                  {form.hasLoginAccess && (
                    <Field label="Custom Role *">
                      <select
                        className={inputClass}
                        value={form.roleId}
                        disabled={!form.departmentId || rolesLoading}
                        onChange={(e) => change("roleId", e.target.value)}
                      >
                        <option value="">
                          {rolesLoading
                            ? "Loading roles..."
                            : !form.departmentId
                              ? "Select department first"
                              : "Select custom role"}
                        </option>

                        {availableRoles.map((role) => (
                          <option key={role._id} value={role._id}>
                            {role.name}
                          </option>
                        ))}
                      </select>

                      <p className="mt-1.5 text-xs text-slate-500">
                        Only active roles from the selected department are shown.
                      </p>

                      {!rolesLoading &&
                        form.departmentId &&
                        availableRoles.length === 0 && (
                          <p className="mt-1.5 text-xs text-amber-600">
                            No active roles found for this department. Create a role in Roles & Permissions first.
                          </p>
                        )}
                    </Field>
                  )}

                  <Field label="Employment Type">

                    <select

                      className={inputClass}

                      value={form.employmentType}

                      onChange={(e) =>

                        change(

                          "employmentType",

                          e.target.value as StaffEmploymentType

                        )

                      }

                    >

                      <option value="FULL_TIME">Full Time</option>

                      <option value="PART_TIME">Part Time</option>

                      <option value="CONTRACT">Contract</option>

                      <option value="TEMPORARY">Temporary</option>

                    </select>

                  </Field>



                  <Field label="Shift">

                    <select

                      className={inputClass}

                      value={form.shift}

                      onChange={(e) =>

                        change(

                          "shift",

                          e.target.value as StaffShift

                        )

                      }

                    >

                      <option value="MORNING">Morning</option>

                      <option value="EVENING">Evening</option>

                      <option value="NIGHT">Night</option>

                      <option value="ROTATIONAL">Rotational</option>

                    </select>

                  </Field>



                  <Field label="Salary">

                    <input

                      type="number"

                      min="0"

                      step="0.01"

                      className={inputClass}

                      value={form.salary}

                      onChange={(e) =>

                        change("salary", e.target.value)

                      }

                      placeholder="Enter salary"

                    />

                  </Field>



                  <Field label="Status">

                    <select

                      className={inputClass}

                      value={form.status}

                      onChange={(e) =>

                        change(

                          "status",

                          e.target.value as StaffStatus

                        )

                      }

                    >

                      <option value="ACTIVE">Active</option>

                      <option value="INACTIVE">Inactive</option>

                      <option value="ON_LEAVE">On Leave</option>

                      <option value="RESIGNED">Resigned</option>

                      <option value="TERMINATED">Terminated</option>

                    </select>

                  </Field>



                  <div className="md:col-span-2">

                    <Field label="Qualifications (comma separated)">

                      <input

                        className={inputClass}

                        value={form.qualification}

                        onChange={(e) =>

                          change("qualification", e.target.value)

                        }

                        placeholder="B.Com, MBA"

                      />

                    </Field>

                  </div>



                </Section>



                {/* Login Access */}

                <Section title="Login Access">



                  <div className="md:col-span-3 rounded-xl border border-slate-200 p-4">



                    <label className="flex items-center gap-3 text-sm font-semibold text-slate-700">

                      <input

                        type="checkbox"

                        checked={form.hasLoginAccess}

                        onChange={(e) => {
                          const enabled = e.target.checked;
                          change("hasLoginAccess", enabled);
                          if (enabled) {
                            setCredentials((old) => ({ ...old, username: form.email || old.username }));
                            setCredentialError("");
                            setLoginModalOpen(true);
                          } else {
                            setLoginModalOpen(false);
                            setCredentials({ username: form.email || "", password: "", confirmPassword: "" });
                          }
                        }}
                      />

                      Enable login access

                    </label>



                    {form.hasLoginAccess && (

                      <div className="mt-4 max-w-md">



                        <Field label="Login Role *">

                          <select

                            className={inputClass}

                            value={form.loginRole}

                            onChange={(e) =>

                              change(

                                "loginRole",

                                e.target.value as StaffLoginRole

                              )

                            }

                          >

                            <option value="PHARMACY">

                              Pharmacy

                            </option>



                            <option value="LAB_TECHNICIAN">

                              Lab Technician

                            </option>



                            <option value="RECEPTIONIST">

                              Receptionist

                            </option>



                            <option value="BILLING">

                              Billing

                            </option>



                            <option value="ACCOUNTANT">

                              Accountant

                            </option>



                            <option value="STORE_MANAGER">

                              Store Manager

                            </option>



                            <option value="HR_MANAGER">

                              HR Manager

                            </option>



                            <option value="GENERAL_STAFF">

                              General Staff

                            </option>

                          </select>

                        </Field>



                        <p className="mt-2 text-xs text-slate-500">
                          This selects the account category. The Custom Role above
                          controls the actual menu permissions.
                        </p>



                      </div>

                    )}



                  </div>



                </Section>

              </>

            )}



          </div>



          {/* Footer Buttons */}

          <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-100 bg-white px-6 py-4 sm:flex-row">



            <button

              type="button"

              onClick={onClose}

              disabled={loading}

              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"

            >

              Cancel

            </button>



            <div className="flex flex-col-reverse gap-2 sm:flex-row">



              {step === 2 && (

                <button

                  type="button"

                  onClick={handlePrevious}

                  disabled={loading}

                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"

                >

                  ← Previous

                </button>

              )}



              {step === 1 ? (

                <button

                  type="button"

                  onClick={handleNext}

                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"

                >

                  Next →

                </button>

              ) : (

                <button

                  disabled={loading}

                  type="submit"

                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"

                >

                  {loading

                    ? "Saving..."

                    : staff

                      ? "Update Employee"

                      : "Final Save"}

                </button>

              )}



            </div>

          </div>

        </form>

      </div>

      {loginModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div><h3 className="text-lg font-bold text-slate-900">Staff Login Credentials</h3><p className="mt-1 text-sm text-slate-500">Enter login details for this staff member.</p></div>
              <button type="button" onClick={() => { setLoginModalOpen(false); change("hasLoginAccess", false); }} className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100">✕</button>
            </div>
            {credentialError && <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{credentialError}</p>}
            <div className="mt-5 space-y-4">
              <Field label="Username / Email *"><input type="email" className={inputClass} value={credentials.username} onChange={(e) => setCredentials((old) => ({ ...old, username: e.target.value }))} placeholder="staff@hospital.com" /></Field>
              <Field label={staff ? "New Password (optional)" : "Password *"}><input type="password" minLength={8} className={inputClass} value={credentials.password} onChange={(e) => setCredentials((old) => ({ ...old, password: e.target.value }))} placeholder={staff ? "Leave blank to keep current password" : "Minimum 8 characters"} /></Field>
              <Field label="Confirm Password"><input type="password" minLength={8} className={inputClass} value={credentials.confirmPassword} onChange={(e) => setCredentials((old) => ({ ...old, confirmPassword: e.target.value }))} placeholder="Re-enter password" /></Field>
              <p className="text-xs text-slate-500">The login account and custom role are saved with this Staff record.</p>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => { setLoginModalOpen(false); change("hasLoginAccess", false); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
              <button type="button" onClick={() => { if (!credentials.username.trim()) return setCredentialError("Please enter username/email."); if (!staff && credentials.password.length < 8) return setCredentialError("Password must contain at least 8 characters."); if (credentials.password && credentials.password.length < 8) return setCredentialError("Password must contain at least 8 characters."); if (credentials.password !== credentials.confirmPassword) return setCredentialError("Passwords do not match."); setCredentialError(""); setLoginModalOpen(false); }} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

}



// Step Indicator

function StepIndicator({

  number,

  title,

  active,

  completed,

}: {

  number: number;

  title: string;

  active: boolean;

  completed: boolean;

}) {

  return (

    <div className="flex items-center gap-2">



      <div

        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${completed

          ? "bg-emerald-600 text-white"

          : active

            ? "bg-emerald-600 text-white"

            : "bg-slate-100 text-slate-500"

          }`}

      >

        {completed ? "✓" : number}

      </div>



      <div className="hidden sm:block">

        <p

          className={`text-xs font-semibold ${active || completed

            ? "text-emerald-700"

            : "text-slate-400"

            }`}

        >

          STEP {number}

        </p>



        <p className="text-xs font-semibold text-slate-700">

          {title}

        </p>

      </div>



    </div>

  );

}



// Section Component

function Section({

  title,

  children,

}: {

  title: string;

  children: ReactNode;

}) {

  return (

    <section className="mb-5 border-b border-slate-100 pb-5 last:border-0">



      <h3 className="mb-3 text-sm font-bold text-slate-800">

        {title}

      </h3>



      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

        {children}

      </div>



    </section>

  );

}



// Field Component

function Field({

  label,

  children,

}: {

  label: string;

  children: ReactNode;

}) {

  return (

    <label className="block">



      <span className={labelClass}>

        {label}

      </span>



      {children}



    </label>

  );

}
