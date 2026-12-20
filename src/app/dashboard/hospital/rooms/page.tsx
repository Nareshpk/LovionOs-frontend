"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import RoomsForm from "@/components/hospital/roomsForm";
import {
  createHospitalRoom,
  deactivateHospitalRoom,
  getHospitalRooms,
  getHospitalWards,
  HospitalRoom,
  RoomPayload,
  WardOption,
} from "@/lib/hospital-rooms-api";

function getWardName(value: HospitalRoom["wardId"]) {
  if (typeof value === "string") return value;
  return value?.wardName || value?.wardCode || "—";
}

function StatusBadge({ status }: { status: HospitalRoom["status"] }) {
  const active = status === "ACTIVE";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
      active
        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
        : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />
      {status}
    </span>
  );
}

export default function RoomManagementPage() {
  const [rooms, setRooms] = useState<HospitalRoom[]>([]);
  const [wards, setWards] = useState<WardOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [search, setSearch] = useState("");
  const [wardFilter, setWardFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<HospitalRoom | null>(null);

  const activeCount = useMemo(() => rooms.filter((room) => room.status === "ACTIVE").length, [rooms]);
  const inactiveCount = useMemo(() => rooms.filter((room) => room.status === "INACTIVE").length, [rooms]);

  const loadWards = useCallback(async () => {
    const list = await getHospitalWards();
    setWards(list);
  }, []);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getHospitalRooms({
        page,
        limit: 10,
        search,
        wardId: wardFilter,
        status: statusFilter,
      });
      const list = Array.isArray(result.data) ? result.data : result.rooms || [];
      setRooms(list);
      setTotal(result.pagination?.total ?? result.total ?? list.length);
      setTotalPages(Math.max(1, result.pagination?.totalPages ?? 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load rooms.");
    } finally {
      setLoading(false);
    }
  }, [page, search, wardFilter, statusFilter]);

  useEffect(() => {
    loadWards().catch((err) => setError(err instanceof Error ? err.message : "Unable to load wards."));
  }, [loadWards]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadRooms(), 250);
    return () => window.clearTimeout(timer);
  }, [loadRooms]);

  function openCreateForm() {
    setEditingRoom(null);
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(room: HospitalRoom) {
    setEditingRoom(room);
    setFormError("");
    setFormOpen(true);
  }

  async function handleSave(payload: RoomPayload) {
    setSaving(true);
    setFormError("");
    setNotice("");
    try {
      if (editingRoom) {
        const { updateHospitalRoom } = await import("@/lib/hospital-rooms-api");
        await updateHospitalRoom(editingRoom._id, payload);
        setNotice("Room updated successfully.");
      } else {
        await createHospitalRoom(payload);
        setNotice("Room created successfully.");
      }
      setFormOpen(false);
      setEditingRoom(null);
      await loadRooms();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Unable to save room.");
      throw err;
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(room: HospitalRoom) {
    if (!window.confirm(`Deactivate room ${room.roomNumber}?`)) return;
    setError("");
    setNotice("");
    try {
      await deactivateHospitalRoom(room._id);
      setNotice(`Room ${room.roomNumber} deactivated successfully.`);
      await loadRooms();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to deactivate room.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50/80 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
              <span className="h-2 w-2 rounded-full bg-indigo-600" /> Hospital Management
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Room Management</h1>
            <p className="mt-1 text-sm text-slate-500">Create and manage hospital rooms by ward, room type and floor.</p>
          </div>
          <button
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-100"
          >
            <span className="text-lg leading-none">＋</span> Add Room
          </button>
        </div>

        {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
        {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total rooms</p>
            <p className="mt-3 text-3xl font-bold tracking-tight">{total}</p>
            <p className="mt-1 text-xs text-slate-400">Rooms matching current filters</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Active on this page</p>
            <p className="mt-3 text-3xl font-bold tracking-tight">{activeCount}</p>
            <p className="mt-1 text-xs text-slate-400">Active rooms</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Inactive on this page</p>
            <p className="mt-3 text-3xl font-bold tracking-tight">{inactiveCount}</p>
            <p className="mt-1 text-xs text-slate-400">Deactivated rooms</p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-semibold">Rooms directory</h2>
                <p className="mt-1 text-xs text-slate-500">Search, filter and update room information.</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                  placeholder="Search room..."
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
                <select
                  value={wardFilter}
                  onChange={(event) => { setWardFilter(event.target.value); setPage(1); }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                >
                  <option value="">All wards</option>
                  {wards.map((ward) => <option key={ward._id} value={ward._id}>{ward.wardName || ward.wardCode || ward._id}</option>)}
                </select>
                <select
                  value={statusFilter}
                  onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                >
                  <option value="">All statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Room</th>
                  <th className="px-5 py-3.5 font-semibold">Ward</th>
                  <th className="px-5 py-3.5 font-semibold">Room type</th>
                  <th className="px-5 py-3.5 font-semibold">Floor</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="px-5 py-14 text-center text-slate-500">Loading rooms...</td></tr>
                ) : rooms.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-16 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-500">▦</div>
                    <p className="font-semibold text-slate-700">No rooms found</p>
                    <p className="mt-1 text-xs text-slate-400">Create a room or change your search filters.</p>
                  </td></tr>
                ) : rooms.map((room) => (
                  <tr key={room._id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-semibold">Room {room.roomNumber}</div>
                      <div className="mt-0.5 max-w-[220px] truncate text-xs text-slate-400">{room.description || "No description"}</div>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{getWardName(room.wardId)}</td>
                    <td className="px-5 py-4"><span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">{room.roomType.replace("_", " ")}</span></td>
                    <td className="px-5 py-4 text-slate-600">{room.floor || "—"}</td>
                    <td className="px-5 py-4"><StatusBadge status={room.status} /></td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEditForm(room)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700">Edit</button>
                        {room.status === "ACTIVE" && (
                          <button onClick={() => void handleDeactivate(room)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50">Deactivate</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs text-slate-500">
              Showing page <span className="font-semibold text-slate-700">{page}</span> of{" "}
              <span className="font-semibold text-slate-700">{totalPages}</span> · {total} rooms
            </p>
            <div className="flex gap-2">
              <button disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
              <button disabled={page >= totalPages || loading} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Next</button>
            </div>
          </div>
        </section>
      </div>

      <RoomsForm
        open={formOpen}
        room={editingRoom}
        wards={wards}
        saving={saving}
        error={formError}
        onClose={() => { if (!saving) setFormOpen(false); }}
        onSubmit={handleSave}
      />
    </main>
  );
}
