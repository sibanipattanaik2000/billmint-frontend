
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, formatINR } from "@/lib/api";

type PartyTab = "customers" | "suppliers";

type CustomerRow = {
  customerId?: string | null;
  customerName?: string | null;
  phone?: string | null;
  invoiceCount?: number | string;
  totalSales?: number | string;
  paidAmount?: number | string;
  balanceAmount?: number | string;
};

type SupplierRow = {
  supplierId?: string | null;
  supplierName?: string | null;
  invoiceCount?: number | string;
  purchaseAmount?: number | string;
  paidAmount?: number | string;
  balanceAmount?: number | string;
};

type PartyRow = CustomerRow | SupplierRow;

const numberValue = (value: unknown) => Number(value ?? 0) || 0;

function dateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function downloadCsv(tab: PartyTab, rows: PartyRow[]) {
  if (!rows.length) return;

  const columns =
    tab === "customers"
      ? [
          ["customerName", "Customer"],
          ["phone", "Phone"],
          ["invoiceCount", "Invoices"],
          ["totalSales", "Total Sales"],
          ["paidAmount", "Paid Amount"],
          ["balanceAmount", "Outstanding"],
        ]
      : [
          ["supplierName", "Supplier"],
          ["invoiceCount", "Bills"],
          ["purchaseAmount", "Purchase Amount"],
          ["paidAmount", "Paid Amount"],
          ["balanceAmount", "Outstanding"],
        ];

  const escapeCsv = (value: unknown) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const csv = [
    columns.map((column) => escapeCsv(column[1])).join(","),
    ...rows.map((row) =>
      columns
        .map(([field]) => {
          const value = row[field as keyof PartyRow];

          if (
            [
              "totalSales",
              "purchaseAmount",
              "paidAmount",
              "balanceAmount",
            ].includes(field)
          ) {
            return escapeCsv(numberValue(value).toFixed(2));
          }

          return escapeCsv(value);
        })
        .join(","),
    ),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `billmint-${tab}-report.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export default function PartiesReportPage() {
  const [activeTab, setActiveTab] = useState<PartyTab>("customers");
  const [from, setFrom] = useState(() => {
    const date = new Date();
    date.setDate(1);
    return dateString(date);
  });
  const [to, setTo] = useState(() => dateString(new Date()));
  const [search, setSearch] = useState("");

  const [customerRows, setCustomerRows] = useState<CustomerRow[]>([]);
  const [supplierRows, setSupplierRows] = useState<SupplierRow[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadReport = useCallback(async () => {
    if (from && to && from > to) {
      setError("Start date cannot be later than end date.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = {
        from: from || undefined,
        to: to || undefined,
      };

      if (activeTab === "customers") {
        const response = await api.reportPartyWiseSales(params);
        const rows = response?.data?.data;

        if (!Array.isArray(rows)) {
          throw new Error("Customer report returned an invalid response.");
        }

        setCustomerRows(rows);
      } else {
        const response = await api.reportPurchaseSummary(params);
        const rows = response?.data?.suppliers;

        if (!Array.isArray(rows)) {
          throw new Error("Supplier report returned an invalid response.");
        }

        setSupplierRows(rows);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the parties report.",
      );
    } finally {
      setLoading(false);
    }
  }, [activeTab, from, to]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const rows: PartyRow[] =
    activeTab === "customers" ? customerRows : supplierRows;

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return rows;

    return rows.filter((row) => {
      const name =
        activeTab === "customers"
          ? (row as CustomerRow).customerName
          : (row as SupplierRow).supplierName;

      const phone =
        activeTab === "customers"
          ? (row as CustomerRow).phone
          : "";

      return (
        String(name ?? "").toLowerCase().includes(query) ||
        String(phone ?? "").toLowerCase().includes(query)
      );
    });
  }, [rows, search, activeTab]);

  const totals = useMemo(() => {
    return rows.reduce(
      (result, row) => {
        result.parties += 1;
        result.invoices += numberValue(row.invoiceCount);
        result.paid += numberValue(row.paidAmount);
        result.balance += numberValue(row.balanceAmount);

        if (activeTab === "customers") {
          result.total += numberValue(
            (row as CustomerRow).totalSales,
          );
        } else {
          result.total += numberValue(
            (row as SupplierRow).purchaseAmount,
          );
        }

        return result;
      },
      {
        parties: 0,
        invoices: 0,
        total: 0,
        paid: 0,
        balance: 0,
      },
    );
  }, [rows, activeTab]);

  const isCustomer = activeTab === "customers";

  return (
    <div className="min-h-full flex-1 bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              href="/reports"
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
            >
              <span aria-hidden="true">←</span>
              Back to Reports
            </Link>

            <p className="text-sm font-medium text-indigo-600">
              Business insights
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Parties Report
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View customer sales, supplier purchases, collections and
              outstanding balances.
            </p>
          </div>

          <button
            type="button"
            onClick={() => downloadCsv(activeTab, filteredRows)}
            disabled={!filteredRows.length || loading}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ↓ Export CSV
          </button>
        </header>

        {/* Tabs */}
        <section className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("customers");
                setSearch("");
              }}
              className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                isCustomer
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Customers
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("suppliers");
                setSearch("");
              }}
              className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                !isCustomer
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Suppliers
            </button>
          </div>
        </section>

        {/* Filters */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                From Date
              </label>
              <input
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                To Date
              </label>
              <input
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                min={from || undefined}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Search Party
              </label>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={
                  isCustomer ? "Search customer or phone" : "Search supplier"
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <button
              type="button"
              onClick={() => void loadReport()}
              disabled={loading}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Loading..." : "↻ Apply Filters"}
            </button>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <div className="font-semibold">Unable to load report</div>
            <p className="mt-1">{error}</p>

            {!isCustomer && (
              <p className="mt-1 text-xs text-red-600">
                Supplier purchase reports are available to Central stores.
              </p>
            )}

            <button
              type="button"
              onClick={() => void loadReport()}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Summary cards */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <SummaryCard
            label={isCustomer ? "Total Customers" : "Total Suppliers"}
            value={String(totals.parties)}
            detail="Parties in this report"
          />

          <SummaryCard
            label={isCustomer ? "Total Invoices" : "Total Bills"}
            value={String(totals.invoices)}
            detail="Transaction count"
          />

          <SummaryCard
            label={isCustomer ? "Total Sales" : "Total Purchases"}
            value={formatINR(totals.total)}
            detail="Transaction value"
          />

          <SummaryCard
            label="Total Received / Paid"
            value={formatINR(totals.paid)}
            detail="Recorded payments"
            valueClass="text-emerald-700"
          />

          <SummaryCard
            label="Outstanding Balance"
            value={formatINR(totals.balance)}
            detail="Pending amount"
            valueClass="text-amber-700"
          />
        </section>

        {/* Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="font-semibold text-slate-900">
                {isCustomer ? "Customer-wise Sales" : "Supplier-wise Purchases"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {filteredRows.length} {isCustomer ? "customers" : "suppliers"}{" "}
                found
              </p>
            </div>

            <span className="text-xs text-slate-500">
              {from ? formatDate(from) : "All dates"} –{" "}
              {to ? formatDate(to) : "Today"}
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-52 items-center justify-center">
              <div className="flex items-center gap-3 text-sm text-slate-500">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                Loading parties report...
              </div>
            </div>
          ) : error ? (
            <div className="px-5 py-12 text-center text-sm text-slate-500">
              Report data is unavailable.
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <div className="text-3xl">👥</div>
              <h3 className="mt-3 font-semibold text-slate-800">
                No parties found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try changing the date range or search term.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Party</th>

                    {isCustomer && (
                      <th className="px-4 py-3 font-semibold">Phone</th>
                    )}

                    <th className="px-4 py-3 text-right font-semibold">
                      {isCustomer ? "Invoices" : "Bills"}
                    </th>

                    <th className="px-4 py-3 text-right font-semibold">
                      {isCustomer ? "Total Sales" : "Purchase Amount"}
                    </th>

                    <th className="px-4 py-3 text-right font-semibold">
                      Paid
                    </th>

                    <th className="px-5 py-3 text-right font-semibold">
                      Outstanding
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row, index) => {
                    const customer = row as CustomerRow;
                    const supplier = row as SupplierRow;

                    const partyName = isCustomer
                      ? customer.customerName || "Unnamed Customer"
                      : supplier.supplierName || "Unnamed Supplier";

                    const partyId = isCustomer
                      ? customer.customerId
                      : supplier.supplierId;

                    const transactionTotal = isCustomer
                      ? customer.totalSales
                      : supplier.purchaseAmount;

                    return (
                      <tr
                        key={`${partyId || partyName}-${index}`}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          {partyId ? (
                            <Link
                              href={
                                isCustomer
                                  ? `/customers/${partyId}`
                                  : `/suppliers/${partyId}`
                              }
                              className="font-semibold text-slate-800 hover:text-indigo-600"
                            >
                              {partyName}
                            </Link>
                          ) : (
                            <span className="font-semibold text-slate-800">
                              {partyName}
                            </span>
                          )}

                          {partyId && (
                            <p className="mt-1 text-xs text-slate-400">
                              View party details →
                            </p>
                          )}
                        </td>

                        {isCustomer && (
                          <td className="px-4 py-4 text-slate-600">
                            {customer.phone || "—"}
                          </td>
                        )}

                        <td className="px-4 py-4 text-right tabular-nums text-slate-700">
                          {numberValue(row.invoiceCount)}
                        </td>

                        <td className="px-4 py-4 text-right font-medium tabular-nums text-slate-800">
                          {formatINR(transactionTotal)}
                        </td>

                        <td className="px-4 py-4 text-right tabular-nums text-emerald-700">
                          {formatINR(row.paidAmount)}
                        </td>

                        <td className="px-5 py-4 text-right font-semibold tabular-nums text-amber-700">
                          {formatINR(row.balanceAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>

                <tfoot className="border-t-2 border-slate-200 bg-slate-50">
                  <tr>
                    <td
                      colSpan={isCustomer ? 2 : 1}
                      className="px-5 py-4 font-bold text-slate-800"
                    >
                      Total
                    </td>

                    <td className="px-4 py-4 text-right font-bold text-slate-800">
                      {totals.invoices}
                    </td>

                    <td className="px-4 py-4 text-right font-bold text-slate-800">
                      {formatINR(totals.total)}
                    </td>

                    <td className="px-4 py-4 text-right font-bold text-emerald-700">
                      {formatINR(totals.paid)}
                    </td>

                    <td className="px-5 py-4 text-right font-bold text-amber-700">
                      {formatINR(totals.balance)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

        <p className="text-xs leading-5 text-slate-500">
          Report values are calculated from saved invoices and payment records
          for the selected date range. Customer balances are based on sales;
          supplier balances are based on purchases. Exchange value is not
          counted as actual money received.
        </p>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  detail,
  valueClass = "text-slate-900",
}: {
  label: string;
  value: string;
  detail: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>

      <p
        className={`mt-2 break-words text-xl font-bold tracking-tight ${valueClass}`}
      >
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-400">{detail}</p>
    </div>
  );
}
