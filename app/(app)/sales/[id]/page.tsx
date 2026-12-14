
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Edit,
  FileText,
  Loader2,
  MapPin,
  Package,
  Phone,
  Printer,
  RefreshCw,
  RotateCcw,
  Trash2,
  User,
} from "lucide-react";
import { api, formatINR } from "@/lib/api";

type SaleItem = {
  id: string;
  itemName: string;
  hsnSac?: string | null;
  quantity: number | string;
  unit?: string | null;
  rate: number | string;
  discountPercent?: number | string;
  discountAmount?: number | string;
  taxableAmount: number | string;
  gstRate?: number | string;
  cgstAmount?: number | string;
  sgstAmount?: number | string;
  igstAmount?: number | string;
  amount: number | string;
  inventoryUnits?: Array<{
    id: string;
    imei?: string | null;
    serialNumber?: string | null;
    status?: string;
  }>;
};

type SalePayment = {
  id: string;
  amount: number | string;
  paymentIn?: {
    id?: string;
    amount?: number | string;
    date?: string;
    paymentMethod?: string;
    reference?: string | null;
    notes?: string | null;
  } | null;
};

type Sale = {
  id: string;
  invoiceNumber: string;
  date: string;
  dueDate?: string | null;
  status: string;
  placeOfSupply?: string | null;
  isInterState?: boolean;

  subtotal: number | string;
  discountAmount: number | string;
  taxableAmount: number | string;
  cgstAmount: number | string;
  sgstAmount: number | string;
  igstAmount: number | string;
  cessAmount?: number | string;
  roundOff?: number | string;
  grandTotal: number | string;
  paidAmount: number | string;
  balanceAmount: number | string;

  paymentMethod?: string | null;
  notes?: string | null;
  terms?: string | null;

  exchangeValue?: number | string;
  exchangeDeviceName?: string | null;
  exchangeImei?: string | null;
  exchangeCondition?: string | null;
  exchangeNotes?: string | null;

  sellerStoreCode?: string | null;
  sellerCountry?: string | null;
  sellerBusinessName?: string | null;
  sellerOwnerName?: string | null;
  sellerPhone?: string | null;
  sellerEmail?: string | null;
  sellerGstin?: string | null;
  sellerAddress?: string | null;
  sellerCity?: string | null;
  sellerState?: string | null;
  sellerPinCode?: string | null;
  sellerLogoUrl?: string | null;

  customer?: {
    id: string;
    name?: string | null;
    businessName?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    gstin?: string | null;
  } | null;

  items: SaleItem[];
  payments?: SalePayment[];
};

const amount = (value: unknown) => Number(value ?? 0) || 0;

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusLabel(status: string) {
  return (status || "UNKNOWN")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusStyle(status: string) {
  switch (status?.toUpperCase()) {
    case "PAID":
      return "bg-green-50 text-green-700 border-green-200";
    case "PARTIALLY_PAID":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "UNPAID":
      return "bg-red-50 text-red-700 border-red-200";
    case "DRAFT":
      return "bg-gray-100 text-gray-700 border-gray-200";
    case "CANCELLED":
      return "bg-red-100 text-red-800 border-red-200";
    case "OVERDUE":
      return "bg-orange-50 text-orange-700 border-orange-200";
    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
        {icon}
        <h2 className="font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value?: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs text-gray-500">{label}</p>
      <div className="break-words text-sm font-medium text-gray-900">
        {value || "—"}
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  bold = false,
  color = "text-gray-800",
}: {
  label: string;
  value: number;
  bold?: boolean;
  color?: string;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 py-2 ${
        bold ? "border-t border-gray-200 pt-3" : ""
      }`}
    >
      <span
        className={`text-sm ${
          bold ? "font-semibold text-gray-900" : "text-gray-600"
        }`}
      >
        {label}
      </span>
      <span
        className={`text-sm tabular-nums ${bold ? "font-bold" : "font-medium"} ${color}`}
      >
        {formatINR(value)}
      </span>
    </div>
  );
}

export default function SaleDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const rawId = params?.id;
  const saleId = Array.isArray(rawId) ? rawId[0] : rawId;

  const [sale, setSale] = useState<Sale | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const loadSale = useCallback(async (refresh = false) => {
    if (!saleId) {
      setError("Invalid invoice ID.");
      setLoading(false);
      return;
    }

    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await api.sale(saleId);

      if (!response?.data) {
        throw new Error("Invoice not found.");
      }

      setSale(response.data as Sale);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load invoice details.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [saleId]);

  useEffect(() => {
    void loadSale();
  }, [loadSale]);

  const handleCancel = async () => {
    if (!sale) return;

    if (sale.status === "CANCELLED") {
      alert("This invoice is already cancelled.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel invoice ${sale.invoiceNumber}?\n\nThis action will preserve the accounting history and restore eligible inventory.`,
    );

    if (!confirmed) return;

    setActionLoading(true);

    try {
      await api.cancelSale(sale.id);
      await loadSale(true);
      alert("Invoice cancelled successfully.");
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Unable to cancel invoice.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!sale || sale.status !== "DRAFT") return;

    const confirmed = window.confirm(
      `Permanently delete draft invoice ${sale.invoiceNumber}?\n\nThis action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionLoading(true);

    try {
      await api.deleteSale(sale.id);
      alert("Draft invoice deleted successfully.");
      router.push("/sales");
      router.refresh();
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Unable to delete invoice.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading invoice details...
        </div>
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
          <FileText className="mx-auto mb-4 h-10 w-10 text-red-400" />

          <h2 className="text-lg font-semibold text-gray-900">
            Unable to load invoice
          </h2>

          <p className="mt-2 text-sm text-red-600">
            {error || "Invoice not found."}
          </p>

          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => void loadSale()}
              className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white"
            >
              Try Again
            </button>

            <Link
              href="/sales"
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700"
            >
              Back to Sales
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const subtotal = amount(sale.subtotal);
  const discount = amount(sale.discountAmount);
  const taxable = amount(sale.taxableAmount);
  const cgst = amount(sale.cgstAmount);
  const sgst = amount(sale.sgstAmount);
  const igst = amount(sale.igstAmount);
  const cess = amount(sale.cessAmount);
  const roundOff = amount(sale.roundOff);
  const grandTotal = amount(sale.grandTotal);

  const exchangeValue = amount(sale.exchangeValue);
  const paidAmount = amount(sale.paidAmount);
  const balanceAmount = amount(sale.balanceAmount);

  // Exchange is a non-cash adjustment, not a payment received.
  const payableAfterExchange = Math.max(0, grandTotal - exchangeValue);

  const customer = sale.customer;
  const sellerName = sale.sellerBusinessName || "Business";
  const sellerAddress = [
    sale.sellerAddress,
    sale.sellerCity,
    sale.sellerState,
    sale.sellerPinCode,
  ]
    .filter(Boolean)
    .join(", ");

  const paymentHistory = sale.payments || [];

  const quantityTotal = sale.items.reduce(
    (total, item) => total + amount(item.quantity),
    0,
  );

  const isCancelled = sale.status === "CANCELLED";
  const isDraft = sale.status === "DRAFT";

  return (
    <div className="min-h-screen bg-gray-50 px-3 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/sales"
              className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Sales
            </Link>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Invoice Details
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Invoice No: {sale.invoiceNumber}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              onClick={() => void loadSale(true)}
              disabled={refreshing || actionLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            {!isCancelled && (
              <Link
                href={`/sales/new?edit=${encodeURIComponent(sale.id)}`}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <Edit className="h-4 w-4" />
                Edit
              </Link>
            )}

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <Printer className="h-4 w-4" />
              Print
            </button>

            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-3 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
            >
              <Download className="h-4 w-4" />
              Download PDF
            </button>
          </div>
        </div>

        {/* STATUS AND TOTAL CARDS */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Invoice Total</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {formatINR(grandTotal)}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Actual Money Received</p>
            <p className="mt-2 text-2xl font-bold text-green-700">
              {formatINR(paidAmount)}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Exchange Value</p>
            <p className="mt-2 text-2xl font-bold text-blue-700">
              {formatINR(exchangeValue)}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Outstanding Balance</p>
            <p className="mt-2 text-2xl font-bold text-red-600">
              {formatINR(balanceAmount)}
            </p>
          </div>
        </div>

        {/* INVOICE STATUS */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Payment Status
            </p>

            <span
              className={`mt-2 inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold ${statusStyle(sale.status)}`}
            >
              {statusLabel(sale.status)}
            </span>
          </div>

          <div className="text-right">
            <p className="text-xs text-gray-500">Invoice Date</p>
            <p className="mt-1 font-semibold text-gray-900">
              {formatDate(sale.date)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

          {/* LEFT COLUMN */}
          <div className="space-y-5 lg:col-span-2">

            {/* SELLER DETAILS */}
            <Section
              title="Seller Information"
              icon={<FileText className="h-5 w-5 text-gray-500" />}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {sale.sellerLogoUrl && (
                  <img
                    src={sale.sellerLogoUrl}
                    alt="Business logo"
                    className="h-16 w-16 rounded-lg border border-gray-200 object-contain"
                  />
                )}

                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-gray-900">
                    {sellerName}
                  </h3>

                  {sale.sellerOwnerName && (
                    <p className="mt-1 text-sm text-gray-600">
                      {sale.sellerOwnerName}
                    </p>
                  )}

                  {sellerAddress && (
                    <p className="mt-2 flex items-start gap-2 text-sm text-gray-600">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                      {sellerAddress}
                    </p>
                  )}

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Detail
                      label="Phone"
                      value={sale.sellerPhone}
                    />
                    <Detail
                      label="Email"
                      value={sale.sellerEmail}
                    />
                    <Detail
                      label="GSTIN"
                      value={sale.sellerGstin}
                    />
                    <Detail
                      label="Store Code"
                      value={sale.sellerStoreCode}
                    />
                  </div>
                </div>
              </div>
            </Section>

            {/* CUSTOMER DETAILS */}
            <Section
              title="Customer Information"
              icon={<User className="h-5 w-5 text-gray-500" />}
            >
              {customer ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Detail
                    label="Customer Name"
                    value={customer.name || customer.businessName}
                  />

                  <Detail
                    label="Phone"
                    value={
                      customer.phone ? (
                        <a
                          href={`tel:${customer.phone}`}
                          className="inline-flex items-center gap-2 text-blue-600"
                        >
                          <Phone className="h-4 w-4" />
                          {customer.phone}
                        </a>
                      ) : "—"
                    }
                  />

                  <Detail label="Email" value={customer.email} />

                  <Detail
                    label="GSTIN"
                    value={customer.gstin}
                  />

                  <Detail
                    label="Address"
                    value={customer.address}
                  />

                  <Detail
                    label="City / State"
                    value={[customer.city, customer.state]
                      .filter(Boolean)
                      .join(", ")}
                  />
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  Walk-in Customer
                </p>
              )}
            </Section>

            {/* INVOICE DETAILS */}
            <Section
              title="Invoice Information"
              icon={<CalendarDays className="h-5 w-5 text-gray-500" />}
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <Detail
                  label="Invoice Number"
                  value={sale.invoiceNumber}
                />

                <Detail
                  label="Invoice Date"
                  value={formatDate(sale.date)}
                />

                <Detail
                  label="Due Date"
                  value={formatDate(sale.dueDate)}
                />

                <Detail
                  label="Place of Supply"
                  value={sale.placeOfSupply}
                />

                <Detail
                  label="Tax Type"
                  value={sale.isInterState ? "IGST (Inter-State)" : "CGST + SGST (Intra-State)"}
                />

                <Detail
                  label="Payment Method"
                  value={sale.paymentMethod
                    ? sale.paymentMethod.replaceAll("_", " ").toUpperCase()
                    : "Multiple / Not specified"}
                />
              </div>
            </Section>

            {/* ITEMS TABLE */}
            <Section
              title={`Items (${sale.items?.length || 0})`}
              icon={<Package className="h-5 w-5 text-gray-500" />}
            >
              {!sale.items?.length ? (
                <p className="text-sm text-gray-500">
                  No items found.
                </p>
              ) : (
                <div className="-mx-5 overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-5 py-3">Item</th>
                        <th className="px-3 py-3 text-center">HSN</th>
                        <th className="px-3 py-3 text-right">Qty</th>
                        <th className="px-3 py-3 text-right">Rate</th>
                        <th className="px-3 py-3 text-right">Discount</th>
                        <th className="px-3 py-3 text-right">GST</th>
                        <th className="px-5 py-3 text-right">Amount</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {sale.items.map((item, index) => (
                        <tr key={item.id}>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-gray-900">
                              {item.itemName}
                            </p>

                            {item.inventoryUnits?.length ? (
                              <div className="mt-2 space-y-1">
                                {item.inventoryUnits.map((unit) => (
                                  <div
                                    key={unit.id}
                                    className="text-xs text-gray-500"
                                  >
                                    {unit.imei
                                      ? `IMEI: ${unit.imei}`
                                      : unit.serialNumber
                                        ? `Serial: ${unit.serialNumber}`
                                        : "Serialized unit"}
                                  </div>
                                ))}
                              </div>
                            ) : null}
                          </td>

                          <td className="px-3 py-4 text-center text-gray-600">
                            {item.hsnSac || "—"}
                          </td>

                          <td className="px-3 py-4 text-right">
                            {amount(item.quantity)} {item.unit || ""}
                          </td>

                          <td className="px-3 py-4 text-right">
                            {formatINR(amount(item.rate))}
                          </td>

                          <td className="px-3 py-4 text-right">
                            {formatINR(amount(item.discountAmount))}
                            <div className="text-xs text-gray-400">
                              {amount(item.discountPercent)}%
                            </div>
                          </td>

                          <td className="px-3 py-4 text-right">
                            {amount(item.gstRate)}%
                            <div className="text-xs text-gray-400">
                              {sale.isInterState
                                ? formatINR(amount(item.igstAmount))
                                : formatINR(
                                    amount(item.cgstAmount) +
                                    amount(item.sgstAmount),
                                  )}
                            </div>
                          </td>

                          <td className="px-5 py-4 text-right font-semibold text-gray-900">
                            {formatINR(amount(item.amount))}
                          </td>
                        </tr>
                      ))}
                    </tbody>

                    <tfoot className="border-t border-gray-200 bg-gray-50">
                      <tr>
                        <td
                          colSpan={2}
                          className="px-5 py-3 font-semibold text-gray-700"
                        >
                          Total Quantity
                        </td>
                        <td className="px-3 py-3 text-right font-bold">
                          {quantityTotal}
                        </td>
                        <td colSpan={4} />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </Section>

            {/* EXCHANGE DETAILS */}
            {exchangeValue > 0 && (
              <Section
                title="Exchange Device Details"
                icon={<RotateCcw className="h-5 w-5 text-blue-600" />}
              >
                <div className="mb-4 flex items-center justify-between rounded-lg bg-blue-50 p-4">
                  <div>
                    <p className="text-xs font-medium text-blue-700">
                      Exchange Value
                    </p>
                    <p className="mt-1 text-xl font-bold text-blue-800">
                      {formatINR(exchangeValue)}
                    </p>
                  </div>

                  <RotateCcw className="h-7 w-7 text-blue-500" />
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Detail
                    label="Device Name"
                    value={sale.exchangeDeviceName}
                  />

                  <Detail
                    label="IMEI"
                    value={sale.exchangeImei}
                  />

                  <Detail
                    label="Condition"
                    value={sale.exchangeCondition}
                  />

                  <Detail
                    label="Exchange Notes"
                    value={sale.exchangeNotes}
                  />
                </div>
              </Section>
            )}

            {/* PAYMENT HISTORY */}
            <Section
              title={`Payment History (${paymentHistory.length})`}
              icon={<CheckCircle2 className="h-5 w-5 text-gray-500" />}
            >
              {paymentHistory.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-3 py-3">Date</th>
                        <th className="px-3 py-3">Method</th>
                        <th className="px-3 py-3">Reference</th>
                        <th className="px-3 py-3 text-right">Received</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {paymentHistory.map((allocation) => (
                        <tr key={allocation.id}>
                          <td className="px-3 py-4">
                            {formatDateTime(allocation.paymentIn?.date)}
                          </td>

                          <td className="px-3 py-4">
                            {(allocation.paymentIn?.paymentMethod || "—")
                              .replaceAll("_", " ")
                              .toUpperCase()}
                          </td>

                          <td className="px-3 py-4 text-gray-500">
                            {allocation.paymentIn?.reference || "—"}
                          </td>

                          <td className="px-3 py-4 text-right font-semibold text-green-700">
                            {formatINR(amount(allocation.amount))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-lg bg-gray-50 p-5 text-center">
                  <Clock className="mx-auto mb-2 h-7 w-7 text-gray-400" />
                  <p className="text-sm text-gray-500">
                    No payment entries recorded for this invoice.
                  </p>
                </div>
              )}

              <div className="mt-5 border-t border-gray-100 pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">
                    Total actual payments received
                  </span>
                  <span className="font-bold text-green-700">
                    {formatINR(paidAmount)}
                  </span>
                </div>
              </div>
            </Section>

            {/* NOTES */}
            {(sale.notes || sale.terms) && (
              <Section title="Notes & Terms">
                {sale.notes && (
                  <div>
                    <p className="text-xs font-semibold uppercase text-gray-500">
                      Notes
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-gray-800">
                      {sale.notes}
                    </p>
                  </div>
                )}

                {sale.terms && (
                  <div className={sale.notes ? "mt-5 border-t border-gray-100 pt-4" : ""}>
                    <p className="text-xs font-semibold uppercase text-gray-500">
                      Terms & Conditions
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                      {sale.terms}
                    </p>
                  </div>
                )}
              </Section>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-5">

            {/* AMOUNT SUMMARY */}
            <Section title="Invoice Summary">
              <SummaryRow label="Subtotal" value={subtotal} />
              <SummaryRow
                label="Discount"
                value={discount}
                color="text-red-600"
              />
              <SummaryRow label="Taxable Amount" value={taxable} />

              {sale.isInterState ? (
                <SummaryRow label="IGST" value={igst} />
              ) : (
                <>
                  <SummaryRow label="CGST" value={cgst} />
                  <SummaryRow label="SGST" value={sgst} />
                </>
              )}

              {cess > 0 && (
                <SummaryRow label="Cess" value={cess} />
              )}

              {roundOff !== 0 && (
                <SummaryRow label="Round Off" value={roundOff} />
              )}

              <SummaryRow
                label="Grand Total"
                value={grandTotal}
                bold
              />

              {exchangeValue > 0 && (
                <>
                  <div className="my-3 border-t border-dashed border-gray-200" />

                  <SummaryRow
                    label="Exchange Adjustment"
                    value={exchangeValue}
                    color="text-blue-700"
                  />

                  <SummaryRow
                    label="Payable After Exchange"
                    value={payableAfterExchange}
                    bold
                  />
                </>
              )}

              <SummaryRow
                label="Actual Money Received"
                value={paidAmount}
                color="text-green-700"
              />

              <div className="mt-2 rounded-lg bg-red-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-red-800">
                    Balance Due
                  </span>
                  <span className="text-lg font-bold text-red-700">
                    {formatINR(balanceAmount)}
                  </span>
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-gray-200 p-3">
                <p className="text-xs text-gray-500">
                  Accounting calculation
                </p>
                <p className="mt-2 text-xs leading-6 text-gray-600">
                  Invoice Total − Exchange Value − Actual Payments = Outstanding Balance
                </p>
                <p className="mt-2 text-sm font-semibold text-gray-900">
                  {formatINR(grandTotal)} − {formatINR(exchangeValue)} − {formatINR(paidAmount)} = {formatINR(balanceAmount)}
                </p>
              </div>
            </Section>

            {/* PAYMENT STATUS */}
            <Section title="Payment Overview">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">
                    Payment Status
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle(sale.status)}`}
                  >
                    {statusLabel(sale.status)}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-green-500 transition-all"
                    style={{
                      width: `${payableAfterExchange > 0
                        ? Math.min(100, (paidAmount / payableAfterExchange) * 100)
                        : 100}%`,
                    }}
                  />
                </div>

                <div className="flex justify-between text-xs text-gray-500">
                  <span>Received against payable</span>
                  <span>
                    {payableAfterExchange > 0
                      ? `${Math.min(100, Math.round((paidAmount / payableAfterExchange) * 100))}%`
                      : "100%"}
                  </span>
                </div>
              </div>
            </Section>

            {/* ACTIONS */}
            <Section title="Invoice Actions">
              <div className="space-y-3 print:hidden">
                {!isCancelled && (
                  <Link
                    href={`/sales/new?edit=${encodeURIComponent(sale.id)}`}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-3 text-sm font-semibold text-white hover:bg-gray-800"
                  >
                    <Edit className="h-4 w-4" />
                    Edit Invoice
                  </Link>
                )}

                <button
                  onClick={handlePrint}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <Printer className="h-4 w-4" />
                  Print Invoice
                </button>

                {isDraft && (
                  <button
                    onClick={handleDelete}
                    disabled={actionLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {actionLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    Delete Draft
                  </button>
                )}

                {!isDraft && !isCancelled && (
                  <button
                    onClick={handleCancel}
                    disabled={actionLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {actionLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Ban className="h-4 w-4" />
                    )}
                    Cancel Invoice
                  </button>
                )}

                {isCancelled && (
                  <div className="rounded-lg bg-red-50 p-3 text-center text-sm text-red-700">
                    This invoice has been cancelled.
                  </div>
                )}
              </div>
            </Section>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 text-xs text-gray-500">
          <span>Invoice: {sale.invoiceNumber}</span>
          <span>Generated by BillMint</span>
        </div>
      </div>

      {/* PRINT STYLES */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 12mm;
          }

          body {
            background: white !important;
            color: #111827 !important;
          }

          body * {
            visibility: hidden;
          }

          main,
          main *,
          #__next,
          #__next * {
            visibility: visible;
          }

          .print\\:hidden {
            display: none !important;
          }

          .min-h-screen {
            min-height: auto !important;
          }

          .bg-gray-50 {
            background: white !important;
          }

          section {
            break-inside: avoid;
          }

          table {
            width: 100%;
          }

          a {
            color: inherit !important;
            text-decoration: none !important;
          }

          button {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
