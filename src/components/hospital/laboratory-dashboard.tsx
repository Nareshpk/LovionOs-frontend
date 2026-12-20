
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import {
  Activity,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  Plus,
  RefreshCw,
  Search,
  TestTube2,
  X,
} from 'lucide-react';

import {
  laboratoryApi,
  LabCategory,
  LabDashboard,
  LabOrder,
  LabTest,
} from '@/lib/laboratory-api';

import {
  getPrescriptionMasterData,
  PatientOption,
  DoctorOption,
  ConsultationOption,
} from '@/lib/hospital-prescription-api';

type Tab = 'overview' | 'tests' | 'categories' | 'orders';

type TestFormState = {
  name: string;
  code: string;
  categoryId: string;
  specimen: string;
  turnaroundTimeHours: string;
  price: string;
  unit: string;
  referenceRange: string;
};

type OrderFormState = {
  consultationId: string;
  patientId: string;
  patientName: string;
  patientCode: string;
  doctorId: string;
  doctorName: string;
  source: string;
  priority: string;
  sampleType: string;
  testIds: string[];
  notes: string;
};

const initialTestForm: TestFormState = {
  name: '',
  code: '',
  categoryId: '',
  specimen: 'Blood',
  turnaroundTimeHours: '24',
  price: '',
  unit: '',
  referenceRange: '',
};

const initialOrderForm: OrderFormState = {
  consultationId: '',
  patientId: '',
  patientName: '',
  patientCode: '',
  doctorId: '',
  doctorName: '',
  source: 'OPD',
  priority: 'NORMAL',
  sampleType: 'Blood',
  testIds: [],
  notes: '',
};

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50';

const secondaryButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';

const statusClass: Record<string, string> = {
  ORDERED: 'bg-blue-50 text-blue-700',
  SAMPLE_COLLECTED: 'bg-amber-50 text-amber-700',
  PROCESSING: 'bg-violet-50 text-violet-700',
  COMPLETED: 'bg-emerald-50 text-emerald-700',
  CANCELLED: 'bg-rose-50 text-rose-700',
};

const money = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date?: string) => {
  if (!date) return '—';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return '—';

  return parsedDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function LaboratoryDashboard() {
  const [tab, setTab] = useState<Tab>('overview');

  const [dashboard, setDashboard] = useState<LabDashboard | null>(null);
  const [categories, setCategories] = useState<LabCategory[]>([]);
  const [tests, setTests] = useState<LabTest[]>([]);
  const [orders, setOrders] = useState<LabOrder[]>([]);

  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [consultations, setConsultations] = useState<ConsultationOption[]>([]);

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState('');

  const [showTestForm, setShowTestForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showOrderForm, setShowOrderForm] = useState(false);

  const [categoryName, setCategoryName] = useState('');
  const [testForm, setTestForm] = useState<TestFormState>(initialTestForm);
  const [orderForm, setOrderForm] = useState<OrderFormState>(initialOrderForm);

  // Load laboratory data.
  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [dashboardData, categoryData, testData, orderData, masterData] =
        await Promise.all([
          laboratoryApi.dashboard(),
          laboratoryApi.categories(),
          laboratoryApi.tests(search),
          laboratoryApi.orders(search),
          getPrescriptionMasterData(),
        ]);

      setDashboard(dashboardData);
      setCategories(categoryData || []);
      setTests(testData || []);
      setOrders(orderData || []);

      setPatients(masterData.patients || []);
      setDoctors(masterData.doctors || []);
      setConsultations(masterData.consultations || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load laboratory data.'
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  // Create category.
  const submitCategory = async () => {
    if (!categoryName.trim()) return;

    setBusy(true);
    setError('');

    try {
      await laboratoryApi.createCategory({
        name: categoryName.trim(),
      });

      setCategoryName('');
      setShowCategoryForm(false);

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save category.'
      );
    } finally {
      setBusy(false);
    }
  };

  // Create laboratory test.
  const submitTest = async () => {
    if (
      !testForm.name.trim() ||
      !testForm.code.trim() ||
      !testForm.categoryId ||
      !testForm.price
    ) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      await laboratoryApi.createTest({
        ...testForm,
        name: testForm.name.trim(),
        code: testForm.code.trim(),
        turnaroundTimeHours: Number(testForm.turnaroundTimeHours),
        price: Number(testForm.price),
      });

      setShowTestForm(false);
      setTestForm({ ...initialTestForm });

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save laboratory test.'
      );
    } finally {
      setBusy(false);
    }
  };

  // Create laboratory order.
  const submitOrder = async () => {
    if (!orderForm.patientId || orderForm.testIds.length === 0) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      await laboratoryApi.createOrder(orderForm);

      setShowOrderForm(false);
      setOrderForm({ ...initialOrderForm });

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not create laboratory order.'
      );
    } finally {
      setBusy(false);
    }
  };

  // Select or remove a test from an order.
  const toggleTest = (id: string) => {
    setOrderForm((previous) => ({
      ...previous,
      testIds: previous.testIds.includes(id)
        ? previous.testIds.filter((item) => item !== id)
        : [...previous.testIds, id],
    }));
  };

  // Calculate selected test total.
  const selectedTotal = useMemo(() => {
    return tests
      .filter((test) => orderForm.testIds.includes(test._id))
      .reduce((total, test) => total + Number(test.price || 0), 0);
  }, [tests, orderForm.testIds]);

  // Update order status.
  const updateStatus = async (order: LabOrder, status: string) => {
    setUpdatingOrderId(order._id);
    setError('');

    try {
      await laboratoryApi.updateStatus(order._id, status);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not update order status.'
      );
    } finally {
      setUpdatingOrderId('');
    }
  };

  const cards = [
    {
      label: 'Tests Available',
      value: dashboard?.summary.totalTests ?? 0,
      icon: TestTube2,
    },
    {
      label: "Today's Orders",
      value: dashboard?.summary.todayOrders ?? 0,
      icon: ClipboardList,
    },
    {
      label: 'Pending Orders',
      value: dashboard?.summary.pendingOrders ?? 0,
      icon: Activity,
    },
    {
      label: 'Completed',
      value: dashboard?.summary.completedOrders ?? 0,
      icon: CheckCircle2,
    },
  ];

  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'tests', label: 'Lab Tests' },
    { id: 'categories', label: 'Categories' },
    { id: 'orders', label: 'Test Orders' },
  ];

  return (
    <div className="space-y-6 text-slate-800">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
            <FlaskConical size={25} />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Clinical Management / Laboratory
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Laboratory Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage laboratory tests, patient orders, samples and results.
            </p>
          </div>
        </div>

        <button
          onClick={() => void load()}
          disabled={loading}
          className={secondaryButtonClass}
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setError('')}
            className="rounded-lg p-1 hover:bg-rose-100"
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                {card.label}
              </span>

              <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <card.icon size={20} />
              </span>
            </div>

            <div className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
              {loading ? '—' : card.value}
            </div>

            <p className="mt-1 text-xs text-slate-400">
              Laboratory overview
            </p>
          </div>
        ))}
      </div>

      {/* Tabs and actions */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === item.id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {tab === 'categories' && (
            <button
              onClick={() => setShowCategoryForm(true)}
              className={buttonClass}
            >
              <Plus size={16} />
              Add Category
            </button>
          )}

          {tab === 'tests' && (
            <button
              onClick={() => setShowTestForm(true)}
              className={buttonClass}
            >
              <Plus size={16} />
              Add Test
            </button>
          )}

          {(tab === 'orders' || tab === 'overview') && (
            <button
              onClick={() => setShowOrderForm(true)}
              className={buttonClass}
            >
              <Plus size={16} />
              New Test Order
            </button>
          )}
        </div>
      </div>

      {/* Overview and Orders */}
      {(tab === 'overview' || tab === 'orders') && (
        <Panel>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {tab === 'overview'
                  ? 'Recent Laboratory Orders'
                  : 'Laboratory Orders'}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Track patient tests and processing status.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                className="absolute left-3 top-3 text-slate-400"
                size={17}
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search order or patient..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          {loading ? (
            <Loading />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="rounded-l-lg p-3">Order</th>
                    <th className="p-3">Patient</th>
                    <th className="p-3">Tests</th>
                    <th className="p-3">Priority</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="rounded-r-lg p-3">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {orders
                    .slice(0, tab === 'overview' ? 8 : 100)
                    .map((order) => (
                      <tr
                        key={order._id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="p-3">
                          <div className="font-semibold text-slate-800">
                            {order.orderNumber}
                          </div>

                          <div className="mt-1 text-xs text-slate-400">
                            {formatDate(order.createdAt)}
                          </div>
                        </td>

                        <td className="p-3">
                          <div className="font-medium text-slate-800">
                            {order.patientName}
                          </div>

                          <div className="mt-1 text-xs text-slate-400">
                            {order.patientCode || '—'}
                          </div>
                        </td>

                        <td className="p-3">
                          <span className="font-medium">
                            {order.items?.length || 0}
                          </span>{' '}
                          tests
                        </td>

                        <td className="p-3">
                          <span
                            className={`font-semibold ${order.priority === 'NORMAL'
                              ? 'text-slate-600'
                              : 'text-rose-600'
                              }`}
                          >
                            {order.priority}
                          </span>
                        </td>

                        <td className="p-3 font-semibold text-slate-800">
                          {money(order.totalAmount)}
                        </td>

                        <td className="p-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass[order.status] ||
                              'bg-slate-100 text-slate-600'
                              }`}
                          >
                            {order.status.replaceAll('_', ' ')}
                          </span>
                        </td>

                        <td className="p-3">
                          <select
                            aria-label={`Update status for ${order.orderNumber}`}
                            value={order.status}
                            disabled={
                              updatingOrderId === order._id ||
                              ['COMPLETED', 'CANCELLED'].includes(order.status)
                            }
                            onChange={(event) =>
                              void updateStatus(order, event.target.value)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs outline-none focus:border-emerald-500 disabled:bg-slate-100"
                          >
                            <option value="ORDERED">Ordered</option>
                            <option value="SAMPLE_COLLECTED">
                              Sample collected
                            </option>
                            <option value="PROCESSING">Processing</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}

                  {!orders.length && (
                    <tr>
                      <td
                        colSpan={7}
                        className="p-10 text-center text-sm text-slate-400"
                      >
                        No laboratory orders found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {/* Laboratory Tests */}
      {tab === 'tests' && (
        <Panel>
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-900">
              Laboratory Test Catalogue
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              View available tests, specimen types and pricing.
            </p>
          </div>

          {loading ? (
            <Loading />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="rounded-l-lg p-3">Test</th>
                    <th className="p-3">Code</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Specimen</th>
                    <th className="p-3">Turnaround</th>
                    <th className="rounded-r-lg p-3">Price</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {tests.map((test) => (
                    <tr
                      key={test._id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="p-3 font-semibold text-slate-800">
                        {test.name}
                      </td>

                      <td className="p-3 text-slate-600">
                        {test.code}
                      </td>

                      <td className="p-3 text-slate-600">
                        {typeof test.categoryId === 'string'
                          ? '—'
                          : test.categoryId?.name || '—'}
                      </td>

                      <td className="p-3 text-slate-600">
                        {test.specimen}
                      </td>

                      <td className="p-3 text-slate-600">
                        {test.turnaroundTimeHours} hrs
                      </td>

                      <td className="p-3 font-semibold text-slate-800">
                        {money(test.price)}
                      </td>
                    </tr>
                  ))}

                  {!tests.length && (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-10 text-center text-sm text-slate-400"
                      >
                        No laboratory tests added yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {/* Categories */}
      {tab === 'categories' && (
        <div>
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-900">
              Test Categories
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Organize laboratory tests by category.
            </p>
          </div>

          {loading ? (
            <Loading />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {categories.map((category) => (
                <div
                  key={category._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                        <FlaskConical size={20} />
                      </div>

                      <h3 className="font-bold text-slate-800">
                        {category.name}
                      </h3>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${category.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                        }`}
                    >
                      {category.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <p className="mt-4 text-sm text-slate-500">
                    {category.description || 'No description available.'}
                  </p>
                </div>
              ))}

              {!categories.length && (
                <Empty message="No categories created yet." />
              )}
            </div>
          )}
        </div>
      )}

      {/* Add Category Modal */}
      {showCategoryForm && (
        <Modal
          title="Add Test Category"
          subtitle="Create a new laboratory test category."
          onClose={() => setShowCategoryForm(false)}
        >
          <label className="block text-sm font-semibold text-slate-700">
            Category Name

            <input
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="e.g. Hematology"
              className={inputClass}
            />
          </label>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              onClick={() => setShowCategoryForm(false)}
              className={secondaryButtonClass}
            >
              Cancel
            </button>

            <button
              disabled={busy || !categoryName.trim()}
              onClick={() => void submitCategory()}
              className={buttonClass}
            >
              {busy ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </Modal>
      )}

      {/* Add Test Modal */}
      {showTestForm && (
        <Modal
          title="Add Laboratory Test"
          subtitle="Enter the details for the new laboratory test."
          onClose={() => setShowTestForm(false)}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Test Name">
              <input
                value={testForm.name}
                onChange={(event) =>
                  setTestForm((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }
                placeholder="e.g. Complete Blood Count"
                className={inputClass}
              />
            </FormField>

            <FormField label="Test Code">
              <input
                value={testForm.code}
                onChange={(event) =>
                  setTestForm((previous) => ({
                    ...previous,
                    code: event.target.value,
                  }))
                }
                placeholder="e.g. CBC001"
                className={inputClass}
              />
            </FormField>

            <FormField label="Category">
              <select
                value={testForm.categoryId}
                onChange={(event) =>
                  setTestForm((previous) => ({
                    ...previous,
                    categoryId: event.target.value,
                  }))
                }
                className={inputClass}
              >
                <option value="">Select category</option>

                {categories
                  .filter((category) => category.isActive)
                  .map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
              </select>
            </FormField>

            <FormField label="Specimen">
              <select
                value={testForm.specimen}
                onChange={(event) =>
                  setTestForm((previous) => ({
                    ...previous,
                    specimen: event.target.value,
                  }))
                }
                className={inputClass}
              >
                <option value="Blood">Blood</option>
                <option value="Urine">Urine</option>
                <option value="Serum">Serum</option>
                <option value="Plasma">Plasma</option>
                <option value="Stool">Stool</option>
                <option value="Sputum">Sputum</option>
                <option value="Swab">Swab</option>
                <option value="Other">Other</option>
              </select>
            </FormField>

            <FormField label="Price (₹)">
              <input
                type="number"
                min="0"
                value={testForm.price}
                onChange={(event) =>
                  setTestForm((previous) => ({
                    ...previous,
                    price: event.target.value,
                  }))
                }
                placeholder="Enter price"
                className={inputClass}
              />
            </FormField>

            <FormField label="Turnaround Time (Hours)">
              <input
                type="number"
                min="1"
                value={testForm.turnaroundTimeHours}
                onChange={(event) =>
                  setTestForm((previous) => ({
                    ...previous,
                    turnaroundTimeHours: event.target.value,
                  }))
                }
                className={inputClass}
              />
            </FormField>

            <FormField label="Unit">
              <input
                value={testForm.unit}
                onChange={(event) =>
                  setTestForm((previous) => ({
                    ...previous,
                    unit: event.target.value,
                  }))
                }
                placeholder="e.g. mg/dL"
                className={inputClass}
              />
            </FormField>

            <FormField label="Reference Range">
              <input
                value={testForm.referenceRange}
                onChange={(event) =>
                  setTestForm((previous) => ({
                    ...previous,
                    referenceRange: event.target.value,
                  }))
                }
                placeholder="e.g. 4.5 - 11.0"
                className={inputClass}
              />
            </FormField>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              onClick={() => setShowTestForm(false)}
              className={secondaryButtonClass}
            >
              Cancel
            </button>

            <button
              disabled={
                busy ||
                !testForm.name.trim() ||
                !testForm.code.trim() ||
                !testForm.categoryId ||
                !testForm.price ||
                Number(testForm.price) < 0
              }
              onClick={() => void submitTest()}
              className={buttonClass}
            >
              {busy ? 'Saving...' : 'Save Test'}
            </button>
          </div>
        </Modal>
      )}

      {/* Create Order Modal */}
      {showOrderForm && (
        <Modal
          title="Create Laboratory Order"
          subtitle="Select patient, doctor and the required laboratory tests."
          onClose={() => setShowOrderForm(false)}
        >
          <div className="space-y-5">

            {/* Consultation */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Consultation (Optional)
              </label>

              <select
                value={orderForm.consultationId}
                onChange={(event) => {
                  const id = event.target.value;

                  const consultation = consultations.find(
                    (item) => item._id === id
                  );

                  const patient =
                    consultation?.patientId &&
                      typeof consultation.patientId === 'object'
                      ? (consultation.patientId as PatientOption)
                      : patients.find(
                        (item) =>
                          item._id ===
                          String(consultation?.patientId || '')
                      );

                  const doctor =
                    consultation?.doctorId &&
                      typeof consultation.doctorId === 'object'
                      ? (consultation.doctorId as DoctorOption)
                      : doctors.find(
                        (item) =>
                          item._id ===
                          String(consultation?.doctorId || '')
                      );

                  setOrderForm((previous) => ({
                    ...previous,
                    consultationId: id,
                    patientId: patient?._id || '',
                    patientName: patient ? patientDisplayName(patient) : '',
                    patientCode: patient?.uhid || '',
                    doctorId: doctor?._id || '',
                    doctorName: doctor ? doctorDisplayName(doctor) : '',
                  }));
                }}
                className={inputClass}
              >
                <option value="">Select consultation</option>

                {consultations.map((consultation) => (
                  <option
                    key={consultation._id}
                    value={consultation._id}
                  >
                    {consultation.consultationNumber || consultation._id}
                    {' — '}
                    {typeof consultation.patientId === 'object' &&
                      consultation.patientId
                      ? patientDisplayName(
                        consultation.patientId as PatientOption
                      )
                      : 'Patient'}
                  </option>
                ))}
              </select>
            </div>

            {/* Patient */}
            <Autocomplete
              label="Patient *"
              placeholder="Search patient name, UHID or phone..."
              options={patients}
              value={orderForm.patientId}
              getLabel={patientDisplayName}
              getDescription={(patient) =>
                [
                  patient.uhid,
                  patient.phone || patient.phoneNumber,
                  patient.email,
                ]
                  .filter(Boolean)
                  .join(' • ')
              }
              onSelect={(patient) =>
                setOrderForm((previous) => ({
                  ...previous,
                  patientId: patient._id,
                  patientName: patientDisplayName(patient),
                  patientCode: patient.uhid || '',
                }))
              }
              onClear={() =>
                setOrderForm((previous) => ({
                  ...previous,
                  patientId: '',
                  patientName: '',
                  patientCode: '',
                }))
              }
            />

            {/* Doctor */}
            <Autocomplete
              label="Doctor"
              placeholder="Search doctor name or specialization..."
              options={doctors}
              value={orderForm.doctorId}
              getLabel={doctorDisplayName}
              getDescription={(doctor) =>
                [
                  doctor.specialization,
                  doctor.departmentName,
                  doctor.phone,
                ]
                  .filter(Boolean)
                  .join(' • ')
              }
              onSelect={(doctor) =>
                setOrderForm((previous) => ({
                  ...previous,
                  doctorId: doctor._id,
                  doctorName: doctorDisplayName(doctor),
                }))
              }
              onClear={() =>
                setOrderForm((previous) => ({
                  ...previous,
                  doctorId: '',
                  doctorName: '',
                }))
              }
            />

            {/* Source and priority */}
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Source">
                <select
                  value={orderForm.source}
                  onChange={(event) =>
                    setOrderForm((previous) => ({
                      ...previous,
                      source: event.target.value,
                    }))
                  }
                  className={inputClass}
                >
                  <option value="OPD">OPD</option>
                  <option value="IPD">IPD</option>
                  <option value="EMERGENCY">Emergency</option>
                  <option value="WALK_IN">Walk In</option>
                </select>
              </FormField>

              <FormField label="Priority">
                <select
                  value={orderForm.priority}
                  onChange={(event) =>
                    setOrderForm((previous) => ({
                      ...previous,
                      priority: event.target.value,
                    }))
                  }
                  className={inputClass}
                >
                  <option value="NORMAL">Normal</option>
                  <option value="URGENT">Urgent</option>
                  <option value="STAT">STAT</option>
                </select>
              </FormField>

              <FormField label="Sample Type">
                <select
                  value={orderForm.sampleType}
                  onChange={(event) =>
                    setOrderForm((previous) => ({
                      ...previous,
                      sampleType: event.target.value,
                    }))
                  }
                  className={inputClass}
                >
                  <option value="Blood">Blood</option>
                  <option value="Urine">Urine</option>
                  <option value="Serum">Serum</option>
                  <option value="Plasma">Plasma</option>
                  <option value="Stool">Stool</option>
                  <option value="Sputum">Sputum</option>
                  <option value="Swab">Swab</option>
                  <option value="Other">Other</option>
                </select>
              </FormField>
            </div>

            {/* Test selection */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">
                  Select Laboratory Tests *
                </label>

                <span className="text-xs text-slate-500">
                  {orderForm.testIds.length} selected
                </span>
              </div>

              <div className="max-h-60 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
                {tests
                  .filter((test) => test.isActive)
                  .map((test) => (
                    <label
                      key={test._id}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-lg p-3 transition hover:bg-emerald-50"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <input
                          type="checkbox"
                          checked={orderForm.testIds.includes(test._id)}
                          onChange={() => toggleTest(test._id)}
                          className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                        />

                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-800">
                            {test.name}
                          </span>

                          <span className="mt-0.5 block text-xs text-slate-400">
                            {test.code} · {test.specimen}
                          </span>
                        </span>
                      </span>

                      <span className="shrink-0 text-sm font-semibold text-slate-700">
                        {money(test.price)}
                      </span>
                    </label>
                  ))}

                {!tests.filter((test) => test.isActive).length && (
                  <p className="p-5 text-center text-sm text-slate-400">
                    No active tests available. Please add a laboratory test.
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50 p-4">
                <span className="text-sm font-semibold text-slate-700">
                  Total Amount
                </span>

                <span className="text-xl font-bold text-emerald-700">
                  {money(selectedTotal)}
                </span>
              </div>
            </div>

            {/* Notes */}
            <FormField label="Notes">
              <textarea
                value={orderForm.notes}
                onChange={(event) =>
                  setOrderForm((previous) => ({
                    ...previous,
                    notes: event.target.value,
                  }))
                }
                rows={3}
                placeholder="Enter additional notes..."
                className={inputClass}
              />
            </FormField>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              onClick={() => setShowOrderForm(false)}
              className={secondaryButtonClass}
            >
              Cancel
            </button>

            <button
              disabled={
                busy ||
                !orderForm.patientId ||
                orderForm.testIds.length === 0
              }
              onClick={() => void submitOrder()}
              className={buttonClass}
            >
              {busy ? 'Creating...' : 'Create Order'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ------------------------------------------
   Patient and Doctor Display Names
------------------------------------------- */

function patientDisplayName(patient: PatientOption) {
  const details = patient as PatientOption & {
    middleName?: string;
  };

  return (
    [
      details.firstName,
      details.middleName,
      details.lastName,
    ]
      .filter(Boolean)
      .join(' ') ||
    patient.name ||
    patient.patientName ||
    patient.uhid ||
    patient._id
  );
}

function doctorDisplayName(doctor: DoctorOption) {
  const name = [doctor.firstName, doctor.lastName]
    .filter(Boolean)
    .join(' ');

  if (name) {
    return name.toLowerCase().startsWith('dr.')
      ? name
      : `Dr. ${name}`;
  }

  const fallback = doctor.name || doctor.doctorName || doctor._id;

  return fallback.toLowerCase().startsWith('dr.')
    ? fallback
    : `Dr. ${fallback}`;
}

/* ------------------------------------------
   Reusable Panel
------------------------------------------- */

function Panel({ children }: { children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      {children}
    </section>
  );
}

/* ------------------------------------------
   Reusable Form Field
------------------------------------------- */

function FormField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      {children}
    </label>
  );
}

/* ------------------------------------------
   Reusable Loading
------------------------------------------- */

function Loading() {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-500">
      <RefreshCw size={18} className="animate-spin text-emerald-600" />
      Loading laboratory data...
    </div>
  );
}

/* ------------------------------------------
   Reusable Empty State
------------------------------------------- */

function Empty({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}

/* ------------------------------------------
   Reusable Modal
------------------------------------------- */

function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {title}
            </h3>

            {subtitle && (
              <p className="mt-1 text-sm text-slate-500">
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------
   Searchable Patient / Doctor Autocomplete
------------------------------------------- */

function Autocomplete<T extends { _id: string }>({
  label,
  placeholder,
  options,
  value,
  getLabel,
  getDescription,
  onSelect,
  onClear,
}: {
  label: string;
  placeholder: string;
  options: T[];
  value: string;
  getLabel: (item: T) => string;
  getDescription?: (item: T) => string;
  onSelect: (item: T) => void;
  onClear: () => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const editingRef = useRef(false);

  const selected = options.find((item) => item._id === value);
  const selectedLabel = selected ? getLabel(selected) : '';

  // Keep the input synchronized when a consultation fills the selection.
  useEffect(() => {
    if (editingRef.current) {
      editingRef.current = false;
      return;
    }

    setQuery(selectedLabel);
  }, [value, selectedLabel]);

  const filtered = options
    .filter((item) => {
      const searchableText = [
        getLabel(item),
        getDescription?.(item) || '',
      ]
        .join(' ')
        .toLowerCase();

      return searchableText.includes(query.trim().toLowerCase());
    })
    .slice(0, 40);

  return (
    <div className="relative">
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </label>

      <input
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          const nextValue = event.target.value;

          editingRef.current = true;
          setQuery(nextValue);
          setOpen(true);

          if (value) {
            onClear();
          }
        }}
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
      />

      {open && (
        <>
          <button
            type="button"
            aria-label="Close suggestions"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setOpen(false)}
          />

          <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
            {filtered.length > 0 ? (
              filtered.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => {
                    editingRef.current = true;

                    onSelect(item);
                    setQuery(getLabel(item));
                    setOpen(false);
                  }}
                  className="block w-full border-b border-slate-100 px-4 py-3 text-left transition last:border-0 hover:bg-emerald-50"
                >
                  <span className="block text-sm font-semibold text-slate-800">
                    {getLabel(item)}
                  </span>

                  {getDescription && (
                    <span className="mt-1 block text-xs text-slate-500">
                      {getDescription(item)}
                    </span>
                  )}
                </button>
              ))
            ) : (
              <p className="p-4 text-center text-sm text-slate-500">
                No records found.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
