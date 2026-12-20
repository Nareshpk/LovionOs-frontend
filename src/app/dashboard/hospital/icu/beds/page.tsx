
"use client";

import { useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";

import {
  Badge,
  Button,
  Cell,
  Empty,
  ErrorMessage,
  Field,
  Loading,
  Panel,
  Table,
} from "@/components/icu/IcuUI";
import { icuApi } from "@/lib/icu-api";

const FLOOR_OPTIONS = [
  "Ground Floor",
  "First Floor",
  "Second Floor",
  "Third Floor",
];

const ROOM_OPTIONS: Record<string, string[]> = {
  "Ground Floor": ["Room 001", "Room 002", "Room 003", "Room 004"],
  "First Floor": ["Room 101", "Room 102", "Room 103", "Room 104"],
  "Second Floor": ["Room 201", "Room 202", "Room 203", "Room 204"],
  "Third Floor": ["Room 301", "Room 302", "Room 303", "Room 304"],
};

const initialForm = {
  unitName: "MICU",
  bedNumber: "",
  floor: "",
  room: "",
  notes: "",
};

export default function IcuBedsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(initialForm);

  async function load() {
    try {
      setError("");
      setLoading(true);

      const r = await icuApi.beds();
      setItems(r.items || []);
    } catch (e: any) {
      setError(e.message || "Unable to load ICU beds");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function handleFloorChange(floor: string) {
    setForm((prev) => ({
      ...prev,
      floor,
      room: "",
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    setSaving(true);
    setError("");

    try {
      await icuApi.createBed(form);

      setShow(false);
      setForm(initialForm);

      await load();
    } catch (e: any) {
      setError(e.message || "Unable to create ICU bed");
    } finally {
      setSaving(false);
    }
  }

  async function available(id: string) {
    try {
      setError("");

      await icuApi.markBedAvailable(id);

      await load();
    } catch (e: any) {
      setError(e.message || "Unable to update bed status");
    }
  }

  const rooms = form.floor ? ROOM_OPTIONS[form.floor] || [] : [];

  return (
    <div className="space-y-5">

      {/* Actions */}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={load} disabled={loading}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>

        <Button onClick={() => setShow(!show)}>
          <Plus className="h-4 w-4" />
          Add Bed
        </Button>
      </div>

      {/* Error */}
      {error && <ErrorMessage message={error} />}

      {/* Add ICU Bed Form */}
      {show && (
        <Panel title="Add ICU Bed">
          <form
            onSubmit={submit}
            className="grid gap-4 md:grid-cols-2"
          >
            {/* Unit Name */}
            <Field
              label="Unit Name"
              value={form.unitName}
              onChange={(e: any) =>
                setForm({ ...form, unitName: e.target.value })
              }
              required
            />

            {/* Bed Number */}
            <Field
              label="Bed Number"
              value={form.bedNumber}
              onChange={(e: any) =>
                setForm({ ...form, bedNumber: e.target.value })
              }
              required
            />

            {/* Floor Dropdown */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Floor <span className="text-rose-500">*</span>
              </label>

              <select
                value={form.floor}
                onChange={(e) => handleFloorChange(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="">Select Floor</option>

                {FLOOR_OPTIONS.map((floor) => (
                  <option key={floor} value={floor}>
                    {floor}
                  </option>
                ))}
              </select>
            </div>

            {/* Room Dropdown */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Room <span className="text-rose-500">*</span>
              </label>

              <select
                value={form.room}
                onChange={(e) =>
                  setForm({ ...form, room: e.target.value })
                }
                disabled={!form.floor}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">
                  {form.floor ? "Select Room" : "Select Floor First"}
                </option>

                {rooms.map((room) => (
                  <option key={room} value={room}>
                    {room}
                  </option>
                ))}
              </select>
            </div>

            {/* Notes */}
            <div className="md:col-span-2">
              <Field
                label="Notes"
                value={form.notes}
                onChange={(e: any) =>
                  setForm({ ...form, notes: e.target.value })
                }
              />
            </div>

            {/* Form Actions */}
            <div className="flex gap-2 md:col-span-2">
              <Button disabled={saving}>
                {saving ? "Saving..." : "Save Bed"}
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setShow(false);
                  setForm(initialForm);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Panel>
      )}

      {/* ICU Bed Inventory */}
      <Panel title="ICU Bed Inventory">
        {loading ? (
          <Loading />
        ) : items.length ? (
          <Table
            headers={[
              "Bed",
              "Unit",
              "Floor",
              "Room",
              "Status",
              "Action",
            ]}
          >
            {items.map((b) => (
              <tr key={b._id}>
                <Cell>
                  <b>{b.bedNumber}</b>
                </Cell>

                <Cell>{b.unitName}</Cell>

                <Cell>{b.floor || "—"}</Cell>

                <Cell>{b.room || "—"}</Cell>

                <Cell>
                  <Badge
                    tone={
                      b.status === "AVAILABLE"
                        ? "teal"
                        : b.status === "OCCUPIED"
                          ? "rose"
                          : "amber"
                    }
                  >
                    {b.status}
                  </Badge>
                </Cell>

                <Cell>
                  {b.status === "CLEANING" && (
                    <Button
                      variant="secondary"
                      onClick={() => available(b._id)}
                    >
                      Mark available
                    </Button>
                  )}
                </Cell>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>No ICU beds added yet.</Empty>
        )}
      </Panel>
    </div>
  );
}
