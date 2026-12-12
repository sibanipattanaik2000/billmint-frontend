"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";
import BarcodeScanner from "@/components/BarcodeScanner";
import {
  ArrowLeft,
  Barcode,
  Camera,
  Check,
  ChevronDown,
  ImagePlus,
  IndianRupee,
  Package,
  Plus,
  Save,
  Store,
  Upload,
  X,
} from "lucide-react";
import { api } from "@/lib/api";

type MasterOption = {
  id: string;
  name: string;
  shortName?: string;
};

type StoreOption = {
  storeCode: string;
  name: string;
};

type Tab = "pricing" | "stock" | "online";

type FormState = {
  name: string;
  sku: string;
  barcode: string;
  imei: string;
  trackSerial: boolean;
  categoryId: string;
  brandId: string;
  unitId: string;
  sourceStoreCode: string;
  description: string;
  imageUrl: string;
  salePrice: string;
  wholesalePrice: string;
  purchasePrice: string;
  mrp: string;
  salePriceIncludesTax: boolean;
  purchasePriceIncludesTax: boolean;
  gstRate: string;
  discountPercent: string;
  hsnSac: string;
  openingStock: string;
  minimumStock: string;
  trackBatch: boolean;
  trackExpiry: boolean;
  onlineStoreEnabled: boolean;
  onlineStoreDescription: string;
};

const initialForm: FormState = {
  name: "",
  sku: "",
  barcode: "",
  imei: "",
  trackSerial: false,
  categoryId: "",
  brandId: "",
  unitId: "",
  sourceStoreCode: "",
  description: "",
  imageUrl: "",
  salePrice: "",
  wholesalePrice: "",
  purchasePrice: "",
  mrp: "",
  salePriceIncludesTax: true,
  purchasePriceIncludesTax: false,
  gstRate: "18",
  discountPercent: "0",
  hsnSac: "",
  openingStock: "0",
  minimumStock: "0",
  trackBatch: false,
  trackExpiry: false,
  onlineStoreEnabled: false,
  onlineStoreDescription: "",
};

const inputClass =
  "h-10 w-full rounded border border-[#d6dce5] bg-white px-3 text-[13px] text-[#252b36] outline-none transition placeholder:text-[#a0a8b5] hover:border-[#aeb8c7] focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const labelClass = "mb-1.5 block text-[12px] font-medium text-[#535d6c]";

function Field({
  label,
  children,
  required,
  hint,
}: {
  label: string;
  children: ReactNode;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div className="min-w-0">
      <label className={labelClass}>
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

function SectionTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9edf2] px-5 py-3.5">
      <div>
        <h2 className="text-[14px] font-semibold text-[#283243]">{title}</h2>
        {description && (
          <p className="mt-0.5 text-[11px] text-[#8993a2]">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex shrink-0 items-center gap-2 px-5 py-3.5 text-[13px] font-medium transition ${
        active
          ? "text-blue-600"
          : "text-[#737e8e] hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      {children}
      {active && (
        <span className="absolute inset-x-0 bottom-0 h-[2px] bg-blue-600" />
      )}
    </button>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-md border border-[#e5e9ef] bg-white px-3.5 py-3">
      <span className="min-w-0">
        <span className="block text-[12px] font-medium text-[#354052]">
          {label}
        </span>
        {description && (
          <span className="mt-1 block text-[11px] leading-4 text-[#8993a2]">
            {description}
          </span>
        )}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-5 w-9 rounded-full bg-slate-300 transition peer-checked:bg-blue-600" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
      </span>
    </label>
  );
}

function PriceField({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <Field label={label} required={required}>
      <div className="relative">
        <IndianRupee
          size={13}
          className="absolute left-3 top-3 text-[#9aa3b1]"
        />
        <input
          type="number"
          min="0"
          step="0.01"
          className={`${inputClass} pl-8`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="0.00"
        />
      </div>
    </Field>
  );
}

export default function NewItemPage() {
  const router = useRouter();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const skuInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormState>(initialForm);
  const [tab, setTab] = useState<Tab>("pricing");

  const [units, setUnits] = useState<MasterOption[]>([]);
  const [categories, setCategories] = useState<MasterOption[]>([]);
  const [brands, setBrands] = useState<MasterOption[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);

  const [loadingMasters, setLoadingMasters] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [barcodeScannerOpen, setBarcodeScannerOpen] = useState(false);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  useEffect(() => {
    let cancelled = false;

    async function loadMasters() {
      try {
        setLoadingMasters(true);

        const [mastersResponse, storesResponse, meResponse] = await Promise.all(
          [api.itemMasters(), api.stores(), api.me()],
        );

        if (cancelled) return;

        setUnits(mastersResponse.data.units ?? []);
        setCategories(mastersResponse.data.categories ?? []);
        setBrands(mastersResponse.data.brands ?? []);
        setStores(storesResponse.data ?? []);

        const activeStoreCode = meResponse.data?.business?.storeCode ?? "";

        setForm((previous) => ({
          ...previous,
          sourceStoreCode: previous.sourceStoreCode || activeStoreCode,
        }));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load item masters.",
          );
        }
      } finally {
        if (!cancelled) setLoadingMasters(false);
      }
    }

    void loadMasters();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Select a JPG, PNG, WebP or AVIF image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size cannot exceed 5 MB.");
      event.target.value = "";
      return;
    }

    try {
      setUploading(true);
      const response = await api.uploadItemImage(file);
      update("imageUrl", response.data.url);
      setSuccess("Item image uploaded successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleSave = async (saveAndNew = false) => {
    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Please enter item name.");
      return;
    }

    if (!form.sku.trim()) {
      setError("Please enter a manual Item Code.");
      skuInputRef.current?.focus();
      return;
    }

    if (!form.unitId) {
      setError("Please select a unit.");
      return;
    }

    if (form.trackSerial) {
      if (!/^\d{15}$/.test(form.imei.trim())) {
        setError("IMEI must contain exactly 15 digits.");
        setTab("stock");
        return;
      }

      if (Number(form.openingStock || 0) > 1) {
        setError("A serialized item can have maximum opening stock of 1.");
        setTab("stock");
        return;
      }
    } else if (form.imei.trim()) {
      setError("Enable serial tracking before entering an IMEI.");
      setTab("stock");
      return;
    }

    const numericFields = [
      ["Sale Price", form.salePrice],
      ["Wholesale Price", form.wholesalePrice],
      ["Purchase Price", form.purchasePrice],
      ["MRP", form.mrp],
      ["GST", form.gstRate],
      ["Discount", form.discountPercent],
      ["Opening Stock", form.openingStock],
      ["Minimum Stock", form.minimumStock],
    ] as const;

    for (const [label, value] of numericFields) {
      if (value.trim() !== "" && !Number.isFinite(Number(value))) {
        setError(`${label} must be a valid number.`);
        return;
      }

      if (Number(value || 0) < 0) {
        setError(`${label} cannot be negative.`);
        return;
      }
    }

    if (Number(form.discountPercent || 0) > 100) {
      setError("Discount cannot be greater than 100%.");
      return;
    }

    if (uploading) {
      setError("Please wait for the image upload to finish.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        barcode: form.barcode.trim() || undefined,
        imei: form.trackSerial ? form.imei.trim() : undefined,
        trackSerial: form.trackSerial,
        categoryId: form.categoryId || undefined,
        brandId: form.brandId || undefined,
        unitId: form.unitId,
        sourceStoreCode: form.sourceStoreCode || undefined,
        description: form.description.trim() || undefined,
        imageUrl: form.imageUrl || undefined,
        salePrice: Number(form.salePrice || 0),
        wholesalePrice: Number(form.wholesalePrice || 0),
        purchasePrice: Number(form.purchasePrice || 0),
        mrp: form.mrp === "" ? null : Number(form.mrp),
        salePriceIncludesTax: form.salePriceIncludesTax,
        purchasePriceIncludesTax: form.purchasePriceIncludesTax,
        gstRate: Number(form.gstRate || 0),
        discountPercent: Number(form.discountPercent || 0),
        hsnSac: form.hsnSac.trim() || undefined,
        openingStock: Number(form.openingStock || 0),
        minimumStock: Number(form.minimumStock || 0),
        trackBatch: form.trackBatch,
        trackExpiry: form.trackExpiry,
        onlineStoreEnabled: form.onlineStoreEnabled,
        onlineStoreDescription: form.onlineStoreDescription.trim() || undefined,
      };

      await api.createItem(payload);

      if (saveAndNew) {
        setForm({
          ...initialForm,
          sourceStoreCode: form.sourceStoreCode,
        });
        setTab("pricing");
        setSuccess("Item created successfully. You can add another item.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        router.push("/items");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create item.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-60px)] bg-[#f4f6f9] text-[#283243]">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-5 sm:px-6 lg:px-7">
        {/* PAGE HEADER */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => router.push("/items")}
              className="mt-0.5 flex h-9 w-9 items-center justify-center rounded border border-[#dfe4eb] bg-white text-[#687386] hover:bg-slate-50"
              aria-label="Back to items"
            >
              <ArrowLeft size={17} />
            </button>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[20px] font-semibold tracking-tight text-[#202938]">
                  Add Item
                </h1>
                <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600">
                  NEW
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#8993a2]">
                Add a product or service to your item catalogue.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/items")}
              disabled={saving}
              className="h-9 rounded border border-[#d7dde6] bg-white px-4 text-[12px] font-medium text-[#566174] hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={saving || uploading || loadingMasters}
              className="flex h-9 items-center gap-2 rounded bg-blue-600 px-4 text-[12px] font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? "Saving..." : "Save Item"}
            </button>
          </div>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="mb-4 flex items-start gap-2 rounded border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
            <X size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              className="ml-auto text-red-500"
              aria-label="Dismiss error"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {success && (
          <div className="mb-4 flex items-center gap-2 rounded border border-green-200 bg-green-50 px-4 py-3 text-[12px] text-green-700">
            <Check size={15} />
            {success}
          </div>
        )}

        {loadingMasters && (
          <div className="mb-4 rounded border border-blue-100 bg-blue-50 px-4 py-3 text-[12px] text-blue-700">
            Loading categories, brands, units and stores...
          </div>
        )}

        {/* BASIC ITEM INFORMATION */}
        <section className="overflow-hidden rounded-md border border-[#e0e5ec] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <SectionTitle
            title="Item Details"
            description="Enter the basic information of your product."
            action={
              <span className="text-[11px] text-[#929baa]">
                Fields marked <span className="text-red-500">*</span> are
                required
              </span>
            }
          />

          <div className="grid grid-cols-1 gap-x-6 gap-y-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            <div className="md:col-span-2 xl:col-span-2">
              <Field label="Item Name" required>
                <input
                  className={inputClass}
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder="Enter item name"
                  maxLength={200}
                  autoFocus
                />
              </Field>
            </div>

            <Field label="Item Code" required>
              <div className="flex gap-2">
                <input
                  ref={skuInputRef}
                  className={inputClass}
                  value={form.sku}
                  onChange={(e) => update("sku", e.target.value)}
                  placeholder="Enter item code manually"
                  maxLength={50}
                />
                <button
                  type="button"
                  onClick={() => skuInputRef.current?.focus()}
                  className="h-10 shrink-0 rounded border border-blue-200 bg-blue-50 px-3 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                  title="Enter your own item code"
                >
                  Assign Code
                </button>
              </div>
              <p className="mt-1 text-[10px] text-[#9aa3b1]">
                Enter your own unique item code.
              </p>
            </Field>

            <Field label="Category">
              <div className="relative">
                <select
                  className={`${inputClass} appearance-none pr-8`}
                  value={form.categoryId}
                  onChange={(e) => update("categoryId", e.target.value)}
                >
                  <option value="">Select category</option>
                  {categories.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-3 text-slate-400"
                />
              </div>
            </Field>

            <Field label="Brand">
              <div className="relative">
                <select
                  className={`${inputClass} appearance-none pr-8`}
                  value={form.brandId}
                  onChange={(e) => update("brandId", e.target.value)}
                >
                  <option value="">Select brand</option>
                  {brands.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-3 text-slate-400"
                />
              </div>
            </Field>

            <Field label="Unit" required>
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <select
                    className={`${inputClass} appearance-none pr-8`}
                    value={form.unitId}
                    onChange={(e) => update("unitId", e.target.value)}
                  >
                    <option value="">Select unit</option>
                    {units.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                        {item.shortName ? ` (${item.shortName})` : ""}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute right-3 top-3 text-slate-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => router.push("/settings/units")}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#d6dce5] bg-white text-[#667386] hover:bg-slate-50"
                  title="Manage units"
                >
                  <Plus size={15} />
                </button>
              </div>
            </Field>

            <Field label="Barcode">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Barcode
                    size={15}
                    className="absolute left-3 top-3 text-[#929baa]"
                  />

                  <input
                    className={`${inputClass} pl-9`}
                    value={form.barcode}
                    onChange={(e) => update("barcode", e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.preventDefault();
                    }}
                    placeholder="Scan or enter barcode"
                    maxLength={100}
                    autoComplete="off"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setBarcodeScannerOpen(true)}
                  className="flex h-10 shrink-0 items-center gap-2 rounded border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  <Camera size={16} />
                  Scan
                </button>
              </div>
            </Field>

            {barcodeScannerOpen && (
              <BarcodeScanner
                onDetected={(barcode) => {
                  update("barcode", barcode);
                  setBarcodeScannerOpen(false);
                }}
                onClose={() => setBarcodeScannerOpen(false)}
              />
            )}

            <Field label="HSN / SAC Code">
              <input
                className={inputClass}
                value={form.hsnSac}
                onChange={(e) => update("hsnSac", e.target.value)}
                placeholder="Enter HSN / SAC"
                maxLength={20}
              />
            </Field>

            <Field label="Source Store">
              <div className="relative">
                <select
                  className={`${inputClass} appearance-none pr-8`}
                  value={form.sourceStoreCode}
                  onChange={(e) => update("sourceStoreCode", e.target.value)}
                >
                  <option value="">Not specified</option>
                  {stores.map((store) => (
                    <option key={store.storeCode} value={store.storeCode}>
                      {store.storeCode} — {store.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-3 text-slate-400"
                />
              </div>
            </Field>

            <div className="md:col-span-2 xl:col-span-2">
              <Field label="Description">
                <textarea
                  className="min-h-[76px] w-full resize-y rounded border border-[#d6dce5] bg-white px-3 py-2.5 text-[13px] text-[#252b36] outline-none placeholder:text-[#a0a8b5] focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  placeholder="Enter item description"
                  maxLength={1000}
                />
              </Field>
            </div>

            <Field label="Item Image">
              <div className="flex items-center gap-3">
                <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded border border-dashed border-[#cbd3df] bg-[#f8fafc]">
                  {form.imageUrl ? (
                    <img
                      src={form.imageUrl}
                      alt="Item preview"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <ImagePlus size={24} className="text-[#aab3c0]" />
                  )}
                </div>
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={uploading}
                    className="flex h-9 items-center gap-2 rounded border border-[#d6dce5] bg-white px-3 text-[11px] font-medium text-[#536074] hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Upload size={14} />
                    {uploading ? "Uploading..." : "Upload Image"}
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    disabled={uploading}
                    onChange={handleImageUpload}
                  />
                  <p className="mt-1.5 text-[10px] text-[#9aa3b1]">
                    JPG, PNG, WebP, AVIF · Max 5 MB
                  </p>
                  {form.imageUrl && (
                    <button
                      type="button"
                      onClick={() => update("imageUrl", "")}
                      className="mt-1 text-[10px] font-medium text-red-600 hover:underline"
                    >
                      Remove image
                    </button>
                  )}
                </div>
              </div>
            </Field>
          </div>
        </section>

        {/* PRICING / STOCK / ONLINE STORE */}
        <section className="mt-4 overflow-hidden rounded-md border border-[#e0e5ec] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex overflow-x-auto border-b border-[#e5e9ef] bg-[#fbfcfd] px-2">
            <TabButton
              active={tab === "pricing"}
              onClick={() => setTab("pricing")}
            >
              <IndianRupee size={15} />
              Pricing
            </TabButton>
            <TabButton active={tab === "stock"} onClick={() => setTab("stock")}>
              <Package size={15} />
              Stock
            </TabButton>
            <TabButton
              active={tab === "online"}
              onClick={() => setTab("online")}
            >
              <Store size={15} />
              Online Store
            </TabButton>
          </div>

          <div className="p-5">
            {tab === "pricing" && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-[13px] font-semibold text-[#354052]">
                    Price Details
                  </h3>
                  <p className="mt-1 text-[11px] text-[#929baa]">
                    Enter the selling, wholesale and purchase prices.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
                  <PriceField
                    label="Sale Price"
                    required
                    value={form.salePrice}
                    onChange={(value) => update("salePrice", value)}
                  />
                  <PriceField
                    label="Wholesale Price"
                    value={form.wholesalePrice}
                    onChange={(value) => update("wholesalePrice", value)}
                  />
                  <PriceField
                    label="Purchase Price"
                    value={form.purchasePrice}
                    onChange={(value) => update("purchasePrice", value)}
                  />
                  <PriceField
                    label="MRP"
                    value={form.mrp}
                    onChange={(value) => update("mrp", value)}
                  />
                </div>

                <div className="border-t border-[#edf0f4] pt-4">
                  <h3 className="mb-3 text-[13px] font-semibold text-[#354052]">
                    Tax & Discount
                  </h3>
                  <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Field label="GST Rate">
                      <select
                        className={inputClass}
                        value={form.gstRate}
                        onChange={(e) => update("gstRate", e.target.value)}
                      >
                        {[0, 0.1, 0.25, 3, 5, 12, 18, 28].map((rate) => (
                          <option key={rate} value={rate}>
                            {rate}%
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Discount (%)">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        className={inputClass}
                        value={form.discountPercent}
                        onChange={(e) =>
                          update("discountPercent", e.target.value)
                        }
                        placeholder="0"
                      />
                    </Field>

                    <div className="sm:col-span-2">
                      <p className={labelClass}>Price Tax Settings</p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Toggle
                          checked={form.salePriceIncludesTax}
                          onChange={(value) =>
                            update("salePriceIncludesTax", value)
                          }
                          label="Sale price includes tax"
                        />
                        <Toggle
                          checked={form.purchasePriceIncludesTax}
                          onChange={(value) =>
                            update("purchasePriceIncludesTax", value)
                          }
                          label="Purchase price includes tax"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === "stock" && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-[13px] font-semibold text-[#354052]">
                    Opening Stock
                  </h3>
                  <p className="mt-1 text-[11px] text-[#929baa]">
                    Set the initial quantity and low-stock alert.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
                  <Field label="Opening Stock">
                    <input
                      type="number"
                      min="0"
                      step="0.001"
                      className={inputClass}
                      value={form.openingStock}
                      onChange={(e) => update("openingStock", e.target.value)}
                    />
                  </Field>
                  <Field label="Minimum Stock Alert">
                    <input
                      type="number"
                      min="0"
                      step="0.001"
                      className={inputClass}
                      value={form.minimumStock}
                      onChange={(e) => update("minimumStock", e.target.value)}
                    />
                  </Field>
                </div>

                <div className="border-t border-[#edf0f4] pt-4">
                  <h3 className="mb-3 text-[13px] font-semibold text-[#354052]">
                    Inventory Tracking
                  </h3>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <Toggle
                      checked={form.trackSerial}
                      onChange={(value) => {
                        update("trackSerial", value);
                        if (!value) update("imei", "");
                      }}
                      label="Track serial number / IMEI"
                      description="Use for phones and other individually tracked products."
                    />
                    <Toggle
                      checked={form.trackBatch}
                      onChange={(value) => update("trackBatch", value)}
                      label="Track batches"
                      description="Maintain stock by batch or lot."
                    />
                    <Toggle
                      checked={form.trackExpiry}
                      onChange={(value) => update("trackExpiry", value)}
                      label="Track expiry date"
                      description="Enable expiry tracking for this item."
                    />
                  </div>

                  {form.trackSerial && (
                    <div className="mt-4 max-w-md">
                      <Field
                        label="IMEI Number"
                        required
                        hint="Enter exactly 15 digits."
                      >
                        <input
                          className={inputClass}
                          value={form.imei}
                          onChange={(e) =>
                            update(
                              "imei",
                              e.target.value.replace(/\D/g, "").slice(0, 15),
                            )
                          }
                          placeholder="Enter 15-digit IMEI"
                          inputMode="numeric"
                          maxLength={15}
                        />
                      </Field>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "online" && (
              <div className="max-w-3xl space-y-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded bg-blue-50 text-blue-600">
                    <Store size={17} />
                  </div>
                  <div>
                    <h3 className="text-[13px] font-semibold text-[#354052]">
                      Online Store Settings
                    </h3>
                    <p className="mt-1 text-[11px] text-[#929baa]">
                      Control the online-store listing information for this
                      item.
                    </p>
                  </div>
                </div>

                <Toggle
                  checked={form.onlineStoreEnabled}
                  onChange={(value) => update("onlineStoreEnabled", value)}
                  label="Show this item in Online Store"
                  description="Enables the online-store listing flag for this item. Publishing still depends on your online-store integration."
                />

                <Field label="Online Store Description">
                  <textarea
                    rows={5}
                    maxLength={2000}
                    className="w-full resize-y rounded border border-[#d6dce5] px-3 py-2.5 text-[13px] outline-none placeholder:text-[#a0a8b5] focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    value={form.onlineStoreDescription}
                    onChange={(e) =>
                      update("onlineStoreDescription", e.target.value)
                    }
                    placeholder="Enter the product description for your online store."
                  />
                </Field>
              </div>
            )}
          </div>
        </section>

        {/* BOTTOM ACTIONS */}
        <div className="mt-4 flex flex-wrap  justify-end gap-3 pb-8">
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => router.push("/items")}
              disabled={saving}
              className="h-9 rounded border border-[#d7dde6] bg-white px-4 text-[12px] font-medium text-[#566174] hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={saving || uploading || loadingMasters}
              className="flex h-9 items-center gap-2 rounded border border-blue-600 bg-white px-4 text-[12px] font-semibold text-blue-600 hover:bg-blue-50 disabled:opacity-50"
            >
              <Save size={14} />
              Save & New
            </button>

            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={saving || uploading || loadingMasters}
              className="flex h-9 items-center gap-2 rounded bg-blue-600 px-5 text-[12px] font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? "Saving..." : "Save Item"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
