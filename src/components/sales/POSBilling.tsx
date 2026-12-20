"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  User,
  Phone,
  CreditCard,
  Banknote,
  Smartphone,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import { createSale, type PaymentMethod, type Sale } from "@/lib/sale-api";

export interface POSInventoryItem {
  _id: string;
  medicineId: string | { _id: string };
  medicineName: string;
  batchNumber: string;
  quantity: number;
  sellingPrice: number;
  expiryDate?: string;
}

interface CartItem {
  inventory: POSInventoryItem;
  quantity: number;
  discountPercent: number;
  taxPercent: number;
}

interface POSBillingProps {
  inventory: POSInventoryItem[];
  onSaleCreated?: (sale: Sale) => void;
}

const money = (value: number) =>
  `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function POSBilling({ inventory, onSaleCreated }: POSBillingProps) {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [paidAmount, setPaidAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const filteredInventory = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return inventory;

    return inventory.filter(
      (item) =>
        item.medicineName.toLowerCase().includes(value) ||
        item.batchNumber.toLowerCase().includes(value),
    );
  }, [inventory, search]);

  const totals = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    let tax = 0;

    cart.forEach((item) => {
      const itemSubtotal = item.inventory.sellingPrice * item.quantity;

      const itemDiscount = (itemSubtotal * item.discountPercent) / 100;

      const taxable = itemSubtotal - itemDiscount;
      const itemTax = (taxable * item.taxPercent) / 100;

      subtotal += itemSubtotal;
      discount += itemDiscount;
      tax += itemTax;
    });

    const grandTotal = subtotal - discount + tax;

    const paid = paidAmount.trim() === "" ? grandTotal : Math.max(0, Number(paidAmount) || 0);

    return {
      subtotal,
      discount,
      tax,
      grandTotal,
      paid,
      balance: Math.max(0, grandTotal - paid),
    };
  }, [cart, paidAmount]);

  const addToCart = (item: POSInventoryItem) => {
    setError("");
    setSuccess("");

    if (item.quantity <= 0) {
      setError(`${item.medicineName} is out of stock`);
      return;
    }

    setCart((current) => {
      const existing = current.find((cartItem) => cartItem.inventory._id === item._id);

      if (existing) {
        if (existing.quantity >= item.quantity) {
          setError("Available stock limit reached");
          return current;
        }

        return current.map((cartItem) =>
          cartItem.inventory._id === item._id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem,
        );
      }

      return [
        ...current,
        {
          inventory: item,
          quantity: 1,
          discountPercent: 0,
          taxPercent: 0,
        },
      ];
    });
  };

  const updateQuantity = (inventoryId: string, quantity: number) => {
    setCart((current) =>
      current.map((item) => {
        if (item.inventory._id !== inventoryId) return item;

        return {
          ...item,
          quantity: Math.min(item.inventory.quantity, Math.max(1, quantity)),
        };
      }),
    );
  };

  const updateDiscount = (inventoryId: string, value: number) => {
    setCart((current) =>
      current.map((item) =>
        item.inventory._id === inventoryId
          ? {
              ...item,
              discountPercent: Math.min(100, Math.max(0, value)),
            }
          : item,
      ),
    );
  };

  const updateTax = (inventoryId: string, value: number) => {
    setCart((current) =>
      current.map((item) =>
        item.inventory._id === inventoryId
          ? {
              ...item,
              taxPercent: Math.min(100, Math.max(0, value)),
            }
          : item,
      ),
    );
  };

  const removeItem = (inventoryId: string) => {
    setCart((current) => current.filter((item) => item.inventory._id !== inventoryId));
  };

  const clearCart = () => {
    setCart([]);
    setPaidAmount("");
  };

  const handleCheckout = async () => {
    setError("");
    setSuccess("");

    if (cart.length === 0) {
      setError("Please add at least one medicine");
      return;
    }

    if (customerPhone.trim() && !/^\+?[0-9]{10,15}$/.test(customerPhone.trim())) {
      setError("Enter a valid customer phone number");
      return;
    }

    if (totals.paid > totals.grandTotal) {
      setError("Paid amount cannot exceed the grand total");
      return;
    }

    try {
      setSubmitting(true);

      const sale = await createSale({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        items: cart.map((item) => ({
          inventoryId: item.inventory._id,
          quantity: item.quantity,
          discountPercent: item.discountPercent,
          taxPercent: item.taxPercent,
        })),
        paidAmount: totals.paid,
        paymentMethod,
        notes: notes.trim(),
      });

      setSuccess(`Sale ${sale.invoiceNumber} created successfully`);
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setPaidAmount("");
      setNotes("");

      onSaleCreated?.(sale);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to complete sale");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_420px]">
      {/* LEFT: MEDICINE SELECTION AND CART */}
      <section className="min-w-0 space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Select Medicines</h2>
              <p className="mt-1 text-sm text-slate-500">
                Search and add medicines to the billing cart
              </p>
            </div>

            <span className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
              {filteredInventory.length} Items
            </span>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicine or batch number..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredInventory.map((item) => {
              const expired = item.expiryDate && new Date(item.expiryDate).getTime() < Date.now();

              return (
                <div
                  key={item._id}
                  className="rounded-xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">
                      {item.medicineName}
                    </h3>
                    <span className="shrink-0 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
                      {item.quantity} left
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">Batch: {item.batchNumber}</p>

                  <p className="mt-1 text-xs text-slate-500">
                    {item.expiryDate
                      ? `Expiry: ${new Date(item.expiryDate).toLocaleDateString("en-IN")}`
                      : "Expiry not available"}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="font-bold text-slate-900">{money(item.sellingPrice)}</span>

                    <button
                      type="button"
                      disabled={item.quantity <= 0 || !!expired}
                      onClick={() => addToCart(item)}
                      className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      <Plus size={14} />
                      Add
                    </button>
                  </div>

                  {expired && (
                    <p className="mt-2 text-xs font-medium text-red-600">Expired batch</p>
                  )}
                </div>
              );
            })}
          </div>

          {filteredInventory.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-500">No medicines found</div>
          )}
        </div>

        {/* CART */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div className="flex items-center gap-2">
              <ShoppingCart className="text-emerald-600" size={20} />
              <h2 className="font-bold text-slate-900">Billing Cart ({cart.length})</h2>
            </div>

            <button
              type="button"
              onClick={clearCart}
              disabled={cart.length === 0}
              className="text-sm font-semibold text-red-600 hover:text-red-700 disabled:opacity-40"
            >
              Clear Cart
            </button>
          </div>

          {cart.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <ShoppingCart size={38} className="mx-auto text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700">Your cart is empty</p>
              <p className="mt-1 text-sm text-slate-400">Add medicines to start billing</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Medicine</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Discount %</th>
                    <th className="px-4 py-3">Tax %</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {cart.map((item) => {
                    const base = item.inventory.sellingPrice * item.quantity;
                    const discounted = base - (base * item.discountPercent) / 100;
                    const total = discounted + (discounted * item.taxPercent) / 100;

                    return (
                      <tr key={item.inventory._id}>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-slate-900">
                            {item.inventory.medicineName}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.inventory.batchNumber}
                          </p>
                        </td>

                        <td className="px-4 py-4 font-medium">
                          {money(item.inventory.sellingPrice)}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.inventory._id, item.quantity - 1)}
                              className="rounded-md border p-1 hover:bg-slate-50"
                            >
                              <Minus size={13} />
                            </button>

                            <span className="min-w-5 text-center font-semibold">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() => updateQuantity(item.inventory._id, item.quantity + 1)}
                              disabled={item.quantity >= item.inventory.quantity}
                              className="rounded-md border p-1 hover:bg-slate-50 disabled:opacity-40"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={item.discountPercent}
                            onChange={(e) =>
                              updateDiscount(item.inventory._id, Number(e.target.value))
                            }
                            className="w-16 rounded-lg border border-slate-200 px-2 py-1.5 outline-none focus:border-emerald-500"
                          />
                        </td>

                        <td className="px-4 py-4">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={item.taxPercent}
                            onChange={(e) => updateTax(item.inventory._id, Number(e.target.value))}
                            className="w-16 rounded-lg border border-slate-200 px-2 py-1.5 outline-none focus:border-emerald-500"
                          />
                        </td>

                        <td className="px-4 py-4 font-bold text-slate-900">{money(total)}</td>

                        <td className="px-4 py-4">
                          <button
                            type="button"
                            onClick={() => removeItem(item.inventory._id)}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* RIGHT: CHECKOUT */}
      <aside className="h-fit space-y-5 xl:sticky xl:top-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Customer Details</h2>

          <div className="space-y-3">
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name (optional)"
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div className="relative">
              <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone number (optional)"
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Order Summary</h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>{money(totals.subtotal)}</span>
            </div>

            <div className="flex justify-between text-slate-500">
              <span>Discount</span>
              <span className="text-emerald-600">-{money(totals.discount)}</span>
            </div>

            <div className="flex justify-between text-slate-500">
              <span>Tax</span>
              <span>{money(totals.tax)}</span>
            </div>

            <div className="border-t border-dashed border-slate-200 pt-3">
              <div className="flex justify-between text-base font-bold text-slate-900">
                <span>Grand Total</span>
                <span>{money(totals.grandTotal)}</span>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Payment Method
            </label>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["cash", "Cash", Banknote],
                  ["upi", "UPI", Smartphone],
                  ["card", "Card", CreditCard],
                  ["credit", "Credit", User],
                ] as const
              ).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPaymentMethod(value)}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                    paymentMethod === value
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-semibold text-slate-700">Paid Amount</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              placeholder={totals.grandTotal.toFixed(2)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-emerald-500"
            />
            <p className="mt-1 text-xs text-slate-400">Leave empty to pay the full amount</p>
          </div>

          <div className="mt-4 rounded-xl bg-slate-50 p-4">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Paid</span>
              <span className="font-semibold text-slate-900">{money(totals.paid)}</span>
            </div>

            <div className="mt-2 flex justify-between text-sm">
              <span className="text-slate-500">Balance Due</span>
              <span className="font-bold text-orange-600">{money(totals.balance)}</span>
            </div>
          </div>

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Sale notes (optional)"
            rows={2}
            className="mt-4 w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
          />

          {error && (
            <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>
          )}

          {success && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
              <CheckCircle2 size={18} className="shrink-0" />
              {success}
            </div>
          )}

          <button
            type="button"
            onClick={handleCheckout}
            disabled={submitting || cart.length === 0}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CheckCircle2 size={18} />
                Complete Sale
              </>
            )}
          </button>
        </div>
      </aside>
    </div>
  );
}
