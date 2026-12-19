"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

type Supplier = {
  id: string;
  name: string;
  businessName?: string | null;
  phone?: string | null;
  status?: string;
};

type InventoryItem = {
  id: string;
  name: string;
  sku?: string | null;
  purchasePrice?: number | string | null;
  gstRate?: number | string | null;
  hsnSac?: string | null;
  status?: string;
  trackSerial?: boolean;
  unit?: string | { shortName?: string | null } | null;
};
type BankAccountOption = {
  id: string;
  name: string;
  isCash: boolean;
  currentBalance: number | string;
  status: string;
};
type PurchaseRow = {
  id: string;
  itemId: string;
  name: string;
  itemCode: string;
  serialNumbersText: string;
  imeisText: string;
  trackSerial: boolean;
  qty: number;
  unit: string;
  price: number;
  discountPercent: number;
  discountAmount: number;
  tax: string;
};

const PAYMENT_METHODS: Record<string, string> = {
  CASH: "cash",
  BANK: "bank",
  UPI: "upi",
  CARD: "card",
  OTHERS: "other",
};

const TAX_OPTIONS = [0, 5, 12, 18, 28];

const money = (value: number) =>
  `₹ ${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function parseIdentifiers(value: string): string[] {
  return value
    .split(/[\n,;]+/)
    .map((identifier) => identifier.trim())
    .filter(Boolean);
}

const newRow = (): PurchaseRow => ({
  id: crypto.randomUUID(),
  itemId: "",
  name: "",
  itemCode: "",
  serialNumbersText: "",
  imeisText: "",
  trackSerial: false,
  qty: 1,
  unit: "PCS",
  price: 0,
  discountPercent: 0,
  discountAmount: 0,
  tax: "0",
});

function rowTotals(row: PurchaseRow) {
  const quantity = Math.max(0, Number(row.qty) || 0);
  const rate = Math.max(0, Number(row.price) || 0);
  const gross = quantity * rate;

  const discountPercent = Math.min(
    100,
    Math.max(0, Number(row.discountPercent) || 0),
  );

  const discount = Math.min(gross, gross * (discountPercent / 100));
  const taxable = Math.max(0, gross - discount);
  const gstRate = Math.max(0, Number(row.tax) || 0);
  const gst = taxable * (gstRate / 100);

  return {
    gross,
    discount,
    taxable,
    gst,
    total: taxable + gst,
  };
}

export default function NewPurchasePage() {
  const router = useRouter();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [billingName, setBillingName] = useState("");
  const [phone, setPhone] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [paymentType, setPaymentType] = useState("CASH");
  const [referenceNo, setReferenceNo] = useState("");
  const [paid, setPaid] = useState(true);
  const [bankAccounts, setBankAccounts] = useState<BankAccountOption[]>([]);
  const [bankAccountId, setBankAccountId] = useState("");
  const [paidAmount, setPaidAmount] = useState("0");
  const [purchaseDate, setPurchaseDate] = useState(() => {
    const date = new Date();

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  });

  const [rows, setRows] = useState<PurchaseRow[]>([newRow()]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      setLoadingOptions(true);
      setLoadError("");

      try {
        const [supplierResponse, itemResponse, accountResponse] =
          await Promise.all([
            api.suppliers({ page: 1, limit: 100 }),
            api.items({ page: 1, limit: 100 }),
            api.cashBankAccounts({
              page: 1,
              limit: 100,
              status: "ACTIVE",
            }),
          ]);

        if (!active) return;

        const activeSuppliers = (supplierResponse.data ?? []).filter(
          (supplier: Supplier) =>
            !supplier.status || supplier.status === "ACTIVE",
        );

        setSuppliers(activeSuppliers);
        const activeAccounts = (accountResponse.data ?? []).filter(
          (account: BankAccountOption) => account.status === "ACTIVE",
        );

        setBankAccounts(activeAccounts);

        setBankAccountId(
          activeAccounts.find((account) => account.isCash)?.id ??
            activeAccounts[0]?.id ??
            "",
        );
        const requestedSupplierId = new URLSearchParams(
          window.location.search,
        ).get("supplier");

        if (
          requestedSupplierId &&
          activeSuppliers.some(
            (supplier: Supplier) => supplier.id === requestedSupplierId,
          )
        ) {
          setSupplierId(requestedSupplierId);
        }

        setInventory(
          (itemResponse.data ?? []).filter(
            (item: InventoryItem) => !item.status || item.status === "ACTIVE",
          ),
        );
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load suppliers and inventory.",
          );
        }
      } finally {
        if (active) setLoadingOptions(false);
      }
    }

    void loadOptions();

    return () => {
      active = false;
    };
  }, []);

  const totals = useMemo(
    () =>
      rows.reduce(
        (result, row) => {
          const line = rowTotals(row);

          result.quantity += Math.max(0, Number(row.qty) || 0);
          result.subtotal += line.gross;
          result.discount += line.discount;
          result.taxable += line.taxable;
          result.gst += line.gst;
          result.total += line.total;

          return result;
        },
        {
          quantity: 0,
          subtotal: 0,
          discount: 0,
          taxable: 0,
          gst: 0,
          total: 0,
        },
      ),
    [rows],
  );

  const updateRow = useCallback(
    (rowId: string, field: keyof PurchaseRow, value: string | number) => {
      setRows((current) =>
        current.map((row) => {
          if (row.id !== rowId) return row;

          const updated = { ...row, [field]: value };

          const findByName = (name: string) =>
            inventory.find(
              (item) => item.name.toLowerCase() === name.trim().toLowerCase(),
            );

          const applyItem = (item: InventoryItem | undefined) => {
            if (!item) return;

            updated.itemId = item.id;
            updated.name = item.name;
            updated.itemCode = item.sku ?? "";
            updated.price = Number(item.purchasePrice ?? 0);
            updated.tax = String(Number(item.gstRate ?? 0));
            updated.trackSerial = Boolean(item.trackSerial);

            const unit = item.unit;

            updated.unit =
              typeof unit === "string"
                ? unit || "PCS"
                : unit?.shortName || "PCS";
          };

          if (field === "name") {
            const selected = findByName(String(value));

            if (selected) {
              applyItem(selected);
            } else {
              updated.itemId = "";
              updated.itemCode = "";
              updated.trackSerial = false;
            }
          }

          if (field === "itemCode") {
            const selected = inventory.find(
              (item) =>
                item.sku?.toLowerCase() === String(value).trim().toLowerCase(),
            );

            if (selected) applyItem(selected);
          }

          if (
            field === "qty" ||
            field === "price" ||
            field === "discountPercent"
          ) {
            const gross =
              Math.max(0, Number(updated.qty) || 0) *
              Math.max(0, Number(updated.price) || 0);

            updated.discountAmount = Number(
              (
                gross *
                (Math.min(
                  100,
                  Math.max(0, Number(updated.discountPercent) || 0),
                ) /
                  100)
              ).toFixed(2),
            );
          }

          return updated;
        }),
      );
    },
    [inventory],
  );

  const addRow = () => setRows((current) => [...current, newRow()]);

  const removeRow = (rowId: string) => {
    setRows((current) =>
      current.length > 1 ? current.filter((row) => row.id !== rowId) : current,
    );
  };

  async function handleSave() {
    if (saving) return;

    setSaveError("");

    if (!supplierId) {
      setSaveError("Select an existing supplier before saving.");
      return;
    }

    if (
      !purchaseDate ||
      Number.isNaN(new Date(`${purchaseDate}T12:00:00`).getTime())
    ) {
      setSaveError("Enter a valid purchase date.");
      return;
    }

    const validRows = rows.filter((row) => row.name.trim());

    if (validRows.length === 0) {
      setSaveError("Add at least one purchase item.");
      return;
    }

    const allSerialNumbers = new Set<string>();
    const allImeis = new Set<string>();

    for (const row of validRows) {
      const name = row.name.trim();
      const quantity = Number(row.qty);
      const price = Number(row.price);
      const discount = Number(row.discountPercent);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        setSaveError(`Quantity for "${name}" must be greater than zero.`);
        return;
      }

      if (!Number.isFinite(price) || price < 0) {
        setSaveError(`Price for "${name}" cannot be negative.`);
        return;
      }

      if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
        setSaveError(`Discount for "${name}" must be between 0% and 100%.`);
        return;
      }

      const serialNumbers = parseIdentifiers(row.serialNumbersText);
      const imeis = parseIdentifiers(row.imeisText);

      if (row.trackSerial) {
        if (!Number.isInteger(quantity)) {
          setSaveError(
            `Quantity for serial-tracked item "${name}" must be a whole number.`,
          );
          return;
        }

        if (serialNumbers.length === 0 && imeis.length === 0) {
          setSaveError(
            `Enter a serial number or IMEI for every unit of "${name}".`,
          );
          return;
        }

        if (
          (serialNumbers.length > 0 && serialNumbers.length !== quantity) ||
          (imeis.length > 0 && imeis.length !== quantity)
        ) {
          setSaveError(
            `"${name}" has quantity ${quantity}. Provide exactly ${quantity} serial numbers or exactly ${quantity} IMEIs. If you provide both types, each list must contain ${quantity} identifiers.`,
          );
          return;
        }

        for (const imei of imeis) {
          if (!/^\d{15}$/.test(imei)) {
            setSaveError(
              `Each IMEI for "${name}" must contain exactly 15 digits.`,
            );
            return;
          }

          if (allImeis.has(imei)) {
            setSaveError(`IMEI "${imei}" is duplicated in this purchase.`);
            return;
          }

          allImeis.add(imei);
        }

        for (const serialNumber of serialNumbers) {
          if (allSerialNumbers.has(serialNumber)) {
            setSaveError(
              `Serial number "${serialNumber}" is duplicated in this purchase.`,
            );
            return;
          }

          allSerialNumbers.add(serialNumber);
        }
      } else if (serialNumbers.length > 0 || imeis.length > 0) {
        setSaveError(
          `"${name}" is not configured for serial tracking. Remove its IMEIs and serial numbers or enable serial tracking in the item settings.`,
        );
        return;
      }
    }

    const invoiceTotal = Number(totals.total.toFixed(2));
    const paymentNow = Number(paidAmount);

    if (
      !Number.isFinite(paymentNow) ||
      paymentNow < 0 ||
      paymentNow > invoiceTotal
    ) {
      setSaveError("Paid amount must be between zero and the purchase total.");
      return;
    }

    if (paymentNow > 0 && !bankAccountId) {
      setSaveError("Select a cash or bank account before recording a payment.");
      return;
    }
    const notes = [
      billingName.trim() ? `Billing name: ${billingName.trim()}` : "",
      phone.trim() ? `Phone: ${phone.trim()}` : "",
      billingAddress.trim() ? `Billing address: ${billingAddress.trim()}` : "",
      shippingAddress.trim()
        ? `Shipping address: ${shippingAddress.trim()}`
        : "",
      referenceNo.trim() ? `Reference: ${referenceNo.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const payload = {
      supplierId,
      date: new Date(`${purchaseDate}T12:00:00`).toISOString(),
      paymentMethod: PAYMENT_METHODS[paymentType] ?? "cash",
      paidAmount: paymentNow,
      bankAccountId: paymentNow > 0 ? bankAccountId : null,
      notes,
      items: validRows.map((row) => {
        const serialNumbers = parseIdentifiers(row.serialNumbersText);
        const imeis = parseIdentifiers(row.imeisText);

        const item = inventory.find((entry) => entry.id === row.itemId);

        return {
          ...(row.itemId ? { itemId: row.itemId } : {}),
          itemName: row.name.trim(),
          hsnSac: item?.hsnSac ?? "",
          quantity: Number(row.qty),
          unit: row.unit === "NONE" ? "" : row.unit,
          rate: Number(row.price),
          discountPercent: Number(row.discountPercent),
          gstRate: Number(row.tax) || 0,
          ...(row.trackSerial
            ? {
                ...(serialNumbers.length > 0 ? { serialNumbers } : {}),
                ...(imeis.length > 0 ? { imeis } : {}),
              }
            : {}),
        };
      }),
    };

    setSaving(true);

    try {
      await api.createPurchase(payload);
      router.push("/purchases");
      router.refresh();
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Unable to save purchase. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">New Purchase</h1>
          <p className="mt-1 text-sm text-gray-500">
            Record supplier purchases and update inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/purchases")}
          disabled={saving}
          className="rounded-md border px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>

      {loadError && (
        <div className="mx-6 mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {loadError}
        </div>
      )}

      {saveError && (
        <div
          className="mx-6 mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          role="alert"
        >
          {saveError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 border-b px-6 py-5 md:grid-cols-4">
        <div>
          <label className="text-xs font-medium text-gray-500">
            Supplier *
          </label>
          <select
            value={supplierId}
            disabled={loadingOptions || saving}
            onChange={(event) => {
              const selected = suppliers.find(
                (supplier) => supplier.id === event.target.value,
              );

              setSupplierId(selected?.id ?? "");
              setBillingName(selected?.businessName || selected?.name || "");
              setPhone(selected?.phone ?? "");
            }}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
          >
            <option value="">
              {loadingOptions ? "Loading suppliers..." : "Select supplier"}
            </option>
            {suppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>
                {supplier.businessName || supplier.name}
              </option>
            ))}
          </select>

          {!loadingOptions && suppliers.length === 0 && (
            <p className="mt-1 text-xs text-amber-700">
              No active suppliers found. Add a supplier first.
            </p>
          )}
        </div>

        <div>
          <label className="text-xs font-medium text-gray-500">
            Billing Name
          </label>
          <input
            value={billingName}
            onChange={(event) => setBillingName(event.target.value)}
            disabled={saving}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-gray-500">
            Phone Number
          </label>
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            disabled={saving}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-gray-500">
            Invoice Number
          </label>
          <div className="mt-1 rounded-md border bg-gray-50 px-3 py-2 text-sm text-gray-500">
            Generated by server
          </div>

          <label className="mt-3 block text-xs font-medium text-gray-500">
            Invoice Date *
          </label>
          <input
            type="date"
            value={purchaseDate}
            max={new Date().toLocaleDateString("en-CA")}
            onChange={(event) => setPurchaseDate(event.target.value)}
            disabled={saving}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 border-b px-6 py-4 md:grid-cols-2">
        <div>
          <label className="text-xs font-medium text-gray-500">
            Billing Address
          </label>
          <textarea
            value={billingAddress}
            onChange={(event) => setBillingAddress(event.target.value)}
            disabled={saving}
            rows={2}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-gray-500">
            Shipping Address
          </label>
          <textarea
            value={shippingAddress}
            onChange={(event) => setShippingAddress(event.target.value)}
            disabled={saving}
            rows={2}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="overflow-x-auto px-6 py-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Purchase Items</h2>
          <button
            type="button"
            onClick={addRow}
            disabled={saving}
            className="text-sm font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50"
          >
            + Add item
          </button>
        </div>

        <table className="w-full min-w-[1450px] text-sm">
          <thead>
            <tr className="border-b text-left text-gray-500">
              <th className="py-3 pr-2">Item</th>
              <th className="px-2 py-3">Item Code</th>
              <th className="px-2 py-3">IMEIs</th>
              <th className="px-2 py-3">Serial Numbers</th>
              <th className="px-2 py-3">Qty</th>
              <th className="px-2 py-3">Unit</th>
              <th className="px-2 py-3 text-right">Price</th>
              <th className="px-2 py-3">Discount %</th>
              <th className="px-2 py-3">GST</th>
              <th className="py-3 pl-2 text-right">Amount</th>
              <th className="py-3 pl-2" />
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => {
              const line = rowTotals(row);

              return (
                <tr key={row.id} className="align-top border-b">
                  <td className="py-3 pr-2">
                    <input
                      list="purchase-inventory"
                      value={row.name}
                      disabled={saving}
                      onChange={(event) =>
                        updateRow(row.id, "name", event.target.value)
                      }
                      placeholder="Type or select item"
                      className="w-48 rounded-md border px-2 py-2"
                    />

                    {row.itemId && (
                      <p className="mt-1 text-xs text-green-700">
                        Existing inventory item
                      </p>
                    )}

                    {row.trackSerial && (
                      <p className="mt-1 text-xs font-medium text-indigo-700">
                        Serial tracking enabled
                      </p>
                    )}
                  </td>

                  <td className="px-2 py-3">
                    <input
                      list="purchase-skus"
                      value={row.itemCode}
                      disabled={saving}
                      onChange={(event) =>
                        updateRow(row.id, "itemCode", event.target.value)
                      }
                      placeholder="SKU"
                      className="w-28 rounded-md border px-2 py-2"
                    />
                  </td>

                  <td className="px-2 py-3">
                    <textarea
                      value={row.imeisText}
                      disabled={saving || !row.trackSerial}
                      onChange={(event) =>
                        updateRow(row.id, "imeisText", event.target.value)
                      }
                      placeholder={
                        row.trackSerial
                          ? "One 15-digit IMEI per line or comma"
                          : "Enable serial tracking first"
                      }
                      rows={3}
                      className="w-56 rounded-md border px-2 py-2 disabled:bg-gray-100 disabled:text-gray-400"
                    />
                    {row.trackSerial && (
                      <p className="mt-1 text-xs text-gray-500">
                        {parseIdentifiers(row.imeisText).length} IMEI(s)
                      </p>
                    )}
                  </td>

                  <td className="px-2 py-3">
                    <textarea
                      value={row.serialNumbersText}
                      disabled={saving || !row.trackSerial}
                      onChange={(event) =>
                        updateRow(
                          row.id,
                          "serialNumbersText",
                          event.target.value,
                        )
                      }
                      placeholder={
                        row.trackSerial
                          ? "One serial number per line or comma"
                          : "Enable serial tracking first"
                      }
                      rows={3}
                      className="w-56 rounded-md border px-2 py-2 disabled:bg-gray-100 disabled:text-gray-400"
                    />
                    {row.trackSerial && (
                      <p className="mt-1 text-xs text-gray-500">
                        {parseIdentifiers(row.serialNumbersText).length} serial
                        number(s)
                      </p>
                    )}
                  </td>

                  <td className="px-2 py-3">
                    <input
                      type="number"
                      min="0.001"
                      step="any"
                      value={row.qty}
                      disabled={saving}
                      onChange={(event) =>
                        updateRow(row.id, "qty", Number(event.target.value))
                      }
                      className="w-20 rounded-md border px-2 py-2"
                    />
                  </td>

                  <td className="px-2 py-3">
                    <input
                      value={row.unit}
                      disabled={saving}
                      onChange={(event) =>
                        updateRow(row.id, "unit", event.target.value)
                      }
                      className="w-20 rounded-md border px-2 py-2"
                    />
                  </td>

                  <td className="px-2 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.price}
                      disabled={saving}
                      onChange={(event) =>
                        updateRow(row.id, "price", Number(event.target.value))
                      }
                      className="w-28 rounded-md border px-2 py-2 text-right"
                    />
                  </td>

                  <td className="px-2 py-3">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={row.discountPercent}
                      disabled={saving}
                      onChange={(event) =>
                        updateRow(
                          row.id,
                          "discountPercent",
                          Number(event.target.value),
                        )
                      }
                      className="w-24 rounded-md border px-2 py-2"
                    />
                  </td>

                  <td className="px-2 py-3">
                    <select
                      value={row.tax}
                      disabled={saving}
                      onChange={(event) =>
                        updateRow(row.id, "tax", event.target.value)
                      }
                      className="rounded-md border px-2 py-2"
                    >
                      {TAX_OPTIONS.map((rate) => (
                        <option key={rate} value={rate}>
                          {rate === 0 ? "None" : `GST ${rate}%`}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="whitespace-nowrap py-3 pl-2 text-right font-medium">
                    {money(line.total)}
                  </td>

                  <td className="py-3 pl-2">
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      disabled={saving || rows.length === 1}
                      aria-label={`Remove ${row.name || "item row"}`}
                      className="text-xl text-red-500 hover:text-red-700 disabled:opacity-30"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <datalist id="purchase-inventory">
          {inventory.map((item) => (
            <option key={item.id} value={item.name} />
          ))}
        </datalist>

        <datalist id="purchase-skus">
          {inventory
            .filter((item) => item.sku)
            .map((item) => (
              <option key={item.id} value={item.sku ?? ""}>
                {item.name}
              </option>
            ))}
        </datalist>

        <div className="mt-6 flex justify-end">
          <div className="w-full max-w-sm space-y-3 rounded-lg border bg-gray-50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Total quantity</span>
              <span>{totals.quantity}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Subtotal</span>
              <span>{money(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Discount</span>
              <span>- {money(totals.discount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">GST</span>
              <span>{money(totals.gst)}</span>
            </div>
            <div className="flex justify-between border-t pt-3 text-base font-bold">
              <span>Invoice total</span>
              <span>{money(totals.total)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 border-t px-6 py-5 md:grid-cols-2">
        <div>
          <label className="text-xs font-medium text-gray-500">
            Reference Number
          </label>
          <input
            value={referenceNo}
            onChange={(event) => setReferenceNo(event.target.value)}
            disabled={saving}
            className="mt-1 w-full max-w-md rounded-md border px-3 py-2 text-sm"
          />
          <p className="mt-2 text-xs text-gray-500">
            Reference details are saved in the purchase notes.
          </p>
        </div>

        <div>
          <label className="text-xs font-medium text-gray-500">
            Payment Method
          </label>

          <select
            value={paymentType}
            onChange={(event) => setPaymentType(event.target.value)}
            disabled={saving}
            className="mt-1 block w-full rounded-md border px-3 py-2 text-sm"
          >
            <option value="CASH">Cash</option>
            <option value="BANK">Bank</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="OTHERS">Other</option>
          </select>

          <label className="mt-4 block text-xs font-medium text-gray-500">
            Paid From Account
          </label>

          <select
            value={bankAccountId}
            onChange={(event) => setBankAccountId(event.target.value)}
            disabled={saving || bankAccounts.length === 0}
            className="mt-1 block w-full rounded-md border px-3 py-2 text-sm"
          >
            <option value="">Select cash/bank account</option>

            {bankAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
                {account.isCash ? " (Cash)" : " (Bank)"}
              </option>
            ))}
          </select>

          {bankAccounts.length === 0 && (
            <p className="mt-1 text-xs text-amber-700">
              Create an active cash or bank account before recording a payment.
            </p>
          )}

          <label className="mt-4 block text-xs font-medium text-gray-500">
            Amount Paid Now
          </label>

          <input
            type="number"
            min="0"
            max={totals.total}
            step="0.01"
            value={paidAmount}
            onChange={(event) => setPaidAmount(event.target.value)}
            disabled={saving}
            className="mt-1 block w-full rounded-md border px-3 py-2 text-sm"
          />

          <div className="mt-3 flex justify-between text-sm">
            <span className="text-gray-600">Paid now</span>
            <span className="font-medium">
              {money(Math.max(0, Number(paidAmount) || 0))}
            </span>
          </div>

          <div className="mt-2 flex justify-between text-sm">
            <span className="text-gray-600">Outstanding balance</span>
            <span className="font-semibold">
              {money(
                Math.max(
                  0,
                  totals.total - Math.max(0, Number(paidAmount) || 0),
                ),
              )}
            </span>
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Enter zero for an unpaid purchase, the full amount for a fully paid
            purchase, or any amount in between for a partial payment.
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t bg-gray-50 px-6 py-4">
        <button
          type="button"
          onClick={() => router.push("/purchases")}
          disabled={saving}
          className="rounded-md border px-4 py-2 text-sm hover:bg-white disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loadingOptions || suppliers.length === 0}
          className="rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving purchase..." : "Save purchase"}
        </button>
      </div>
    </div>
  );
}
