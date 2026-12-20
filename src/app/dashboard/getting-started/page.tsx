"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Package,
  Pill,
  Truck,
  ShoppingCart,
  Boxes,
  Users,
  Receipt,
  Sparkles,
  Clock3,
  PartyPopper,
  RotateCcw,
} from "lucide-react";

type SetupStep = {
  id: string;
  title: string;
  description: string;
  href: string;
  buttonText: string;
  estimatedTime: string;
  icon: React.ElementType;
};

const STORAGE_KEY = "pharmaos_getting_started_completed";

const setupSteps: SetupStep[] = [
  {
    id: "medicines",
    title: "Add Your First Medicine",
    description:
      "Create your medicine catalog with medicine names, brands, categories and pricing details.",
    href: "/dashboard/medicines",
    buttonText: "Add Medicines",
    estimatedTime: "5 min",
    icon: Pill,
  },
  {
    id: "suppliers",
    title: "Add Your First Supplier",
    description:
      "Register your medicine distributors and maintain their contact and business information.",
    href: "/dashboard/suppliers",
    buttonText: "Add Supplier",
    estimatedTime: "3 min",
    icon: Truck,
  },
  {
    id: "purchases",
    title: "Create Your First Purchase",
    description:
      "Record purchased medicines with batch numbers, quantities, purchase prices and expiry dates.",
    href: "/dashboard/purchases",
    buttonText: "Create Purchase",
    estimatedTime: "5 min",
    icon: ShoppingCart,
  },
  {
    id: "inventory",
    title: "Check Your Inventory",
    description:
      "Review available stock, medicine quantities, batch information and inventory status.",
    href: "/dashboard/inventory",
    buttonText: "View Inventory",
    estimatedTime: "2 min",
    icon: Boxes,
  },
  {
    id: "customers",
    title: "Add Your First Customer",
    description: "Save customer details to make billing and customer management easier.",
    href: "/dashboard/customers",
    buttonText: "Add Customer",
    estimatedTime: "3 min",
    icon: Users,
  },
  {
    id: "sales",
    title: "Create Your First Sale",
    description: "Start billing medicines, manage payments and generate customer invoices.",
    href: "/dashboard/sales",
    buttonText: "Create Sale",
    estimatedTime: "5 min",
    icon: Receipt,
  },
];

export default function GettingStartedPage() {
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed: unknown = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setCompletedSteps(
            parsed.filter(
              (id): id is string =>
                typeof id === "string" && setupSteps.some((step) => step.id === id),
            ),
          );
        }
      }
    } catch (error) {
      console.error("Unable to load setup progress:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedSteps));
    }
  }, [completedSteps, isLoaded]);

  const totalSteps = setupSteps.length;
  const completedCount = completedSteps.length;
  const progress = Math.round((completedCount / totalSteps) * 100);

  const isCompleted = (id: string) => completedSteps.includes(id);

  const toggleStep = (id: string) => {
    setCompletedSteps((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    );
  };

  const resetProgress = () => {
    if (window.confirm("Are you sure you want to reset your setup progress?")) {
      setCompletedSteps([]);
    }
  };

  const nextStep = setupSteps.find((step) => !isCompleted(step.id));

  if (!isLoaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-600">
            <Sparkles size={16} />
            PHARMAOS ONBOARDING
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            Getting Started
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Follow these simple steps to set up your pharmacy.
          </p>
        </div>

        <button
          onClick={resetProgress}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <RotateCcw size={16} />
          Reset Progress
        </button>
      </div>

      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
            <ClipboardCheck size={26} />
          </div>

          <h2 className="text-xl font-bold sm:text-2xl">Welcome to PharmaOS!</h2>

          <p className="mt-2 text-sm leading-6 text-blue-100">
            Let&apos;s get your pharmacy ready. Complete the setup checklist below to start managing
            medicines, inventory, purchases and sales efficiently.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {nextStep ? (
              <Link
                href={nextStep.href}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
              >
                Continue Setup
                <ArrowRight size={17} />
              </Link>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-green-700">
                <CheckCircle2 size={18} />
                Setup Completed
              </div>
            )}

            <span className="text-xs text-blue-100">
              <Clock3 size={13} className="mr-1 inline" />
              Approximately 23 minutes
            </span>
          </div>
        </div>

        <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full border-[35px] border-white/10" />
        <div className="absolute -bottom-28 right-32 h-64 w-64 rounded-full border-[30px] border-white/10" />
      </div>

      {/* Progress Overview */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Setup Progress</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10">
              <ClipboardCheck size={20} />
            </div>
          </div>

          <div className="mt-4 flex items-end gap-2">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">{progress}%</span>
            <span className="mb-1 text-xs text-gray-500">completed</span>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Completed Steps</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600 dark:bg-green-500/10">
              <CheckCircle2 size={20} />
            </div>
          </div>

          <div className="mt-4 flex items-end gap-2">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">
              {completedCount}
            </span>
            <span className="mb-1 text-xs text-gray-500">of {totalSteps} steps</span>
          </div>

          <p className="mt-4 text-xs text-gray-500">
            {completedCount === totalSteps
              ? "All setup steps completed!"
              : `${totalSteps - completedCount} steps remaining`}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Estimated Time</p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-500/10">
              <Clock3 size={20} />
            </div>
          </div>

          <div className="mt-4 flex items-end gap-2">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">
              {completedCount === totalSteps ? 0 : "23"}
            </span>
            <span className="mb-1 text-xs text-gray-500">minutes</span>
          </div>

          <p className="mt-4 text-xs text-gray-500">Approximate setup time</p>
        </div>
      </div>

      {/* Checklist */}
      <div>
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Pharmacy Setup Checklist
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Complete each step to get your pharmacy ready.
            </p>
          </div>

          <span className="text-sm font-medium text-gray-500">
            {completedCount}/{totalSteps} Completed
          </span>
        </div>

        <div className="space-y-4">
          {setupSteps.map((step, index) => {
            const completed = isCompleted(step.id);
            const Icon = step.icon;

            return (
              <div
                key={step.id}
                className={`group rounded-2xl border bg-white p-5 transition-all duration-200 dark:bg-gray-900 ${
                  completed
                    ? "border-green-200 dark:border-green-900/60"
                    : "border-gray-200 hover:border-blue-200 hover:shadow-md dark:border-gray-800 dark:hover:border-blue-900"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  {/* Step Icon */}
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        completed
                          ? "bg-green-50 text-green-600 dark:bg-green-500/10"
                          : "bg-blue-50 text-blue-600 dark:bg-blue-500/10"
                      }`}
                    >
                      {completed ? <Check size={23} /> : <Icon size={23} />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-gray-400">
                          STEP {String(index + 1).padStart(2, "0")}
                        </span>

                        {completed && (
                          <span className="rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-semibold text-green-700 dark:bg-green-500/10 dark:text-green-400">
                            COMPLETED
                          </span>
                        )}
                      </div>

                      <h3
                        className={`font-semibold ${
                          completed
                            ? "text-gray-500 line-through dark:text-gray-400"
                            : "text-gray-900 dark:text-white"
                        }`}
                      >
                        {step.title}
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
                        {step.description}
                      </p>

                      <div className="mt-3 flex items-center gap-1 text-xs text-gray-400">
                        <Clock3 size={13} />
                        {step.estimatedTime}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:ml-auto">
                    <button
                      onClick={() => toggleStep(step.id)}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                        completed
                          ? "border-green-200 text-green-700 hover:bg-green-50 dark:border-green-900 dark:text-green-400 dark:hover:bg-green-500/10"
                          : "border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                      }`}
                    >
                      {completed ? (
                        <>
                          <CheckCircle2 size={15} />
                          Undo
                        </>
                      ) : (
                        <>
                          <Circle size={15} />
                          Mark Done
                        </>
                      )}
                    </button>

                    <Link
                      href={step.href}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                    >
                      {completed ? "Open" : step.buttonText}
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Completion Banner */}
      {completedCount === totalSteps && (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-6 dark:border-green-900/50 dark:bg-green-950/20">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400">
              <PartyPopper size={25} />
            </div>

            <div>
              <h3 className="font-bold text-green-800 dark:text-green-300">
                Congratulations! Your setup is complete.
              </h3>
              <p className="mt-1 text-sm text-green-700 dark:text-green-400">
                You have completed all the getting started steps. Your PharmaOS workspace is ready
                to use.
              </p>

              <Link
                href="/dashboard"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
              >
                Go to Dashboard
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-900/50">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm dark:bg-gray-800">
            <Package size={21} />
          </div>

          <div className="flex-1">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
              Need help setting up PharmaOS?
            </h3>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Follow the checklist step by step. You can return here anytime to continue your setup.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Back to Dashboard
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
