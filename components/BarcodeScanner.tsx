
"use client";

import { useEffect, useRef, useState } from "react";
import { Barcode, X } from "lucide-react";

type Props = {
  onDetected: (barcode: string) => void;
  onClose: () => void;
};

export default function BarcodeScanner({ onDetected, onClose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [barcode, setBarcode] = useState("");

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function submitBarcode(event?: React.FormEvent) {
    event?.preventDefault();

    const value = barcode.trim();

    if (!value) {
      inputRef.current?.focus();
      return;
    }

    onDetected(value);
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <Barcode size={20} />
            Barcode Scanner
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close scanner"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submitBarcode} className="space-y-4 p-5">
          <div className="rounded-lg bg-blue-50 p-4 text-center">
            <Barcode className="mx-auto mb-2 text-blue-600" size={36} />

            <p className="text-sm font-semibold text-slate-800">
              Ready to scan
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Connect your USB or Bluetooth barcode scanner and scan a product.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Barcode
            </label>

            <input
              ref={inputRef}
              autoFocus
              type="text"
              value={barcode}
              onChange={(event) => setBarcode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === "Tab") {
                  event.preventDefault();
                  submitBarcode();
                }
              }}
              placeholder="Scan barcode here..."
              autoComplete="off"
              className="h-12 w-full rounded-lg border border-blue-300 px-3 text-center text-lg tracking-wider outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <p className="text-center text-xs text-slate-500">
            The scanner will enter the barcode automatically. Press Enter to
            submit if needed.
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={!barcode.trim()}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Find Product
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
