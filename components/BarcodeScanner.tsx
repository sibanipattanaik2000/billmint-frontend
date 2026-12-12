
"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { X, Camera } from "lucide-react";

type Props = {
  onDetected: (barcode: string) => void;
  onClose: () => void;
};

export default function BarcodeScanner({ onDetected, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    let active = true;
    let controls: { stop: () => void } | undefined;
    const reader = new BrowserMultiFormatReader();

    async function startScanner() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera access requires HTTPS or localhost.");
        }

        const devices =
          await BrowserMultiFormatReader.listVideoInputDevices();

        if (!active) return;

        if (!devices.length) {
          throw new Error("No camera was found on this device.");
        }

        const preferredCamera =
          devices.find((device) =>
            /back|rear|environment/i.test(device.label),
          ) ?? devices[0];

        controls = await reader.decodeFromVideoDevice(
          preferredCamera.deviceId,
          videoRef.current!,
          (result) => {
            if (!active || !result) return;

            const value = result.getText().trim();

            if (value) {
              active = false;
              controls?.stop();
              onDetectedRef.current(value);
            }
          },
        );

        if (active) setStarting(false);
        else controls.stop();
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to start the camera scanner.",
          );
          setStarting(false);
        }
      }
    }

    void startScanner();

    return () => {
      active = false;
      controls?.stop();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <Camera size={18} />
            Scan Barcode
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

        <div className="p-4">
          <div className="relative overflow-hidden rounded-lg bg-black">
            <video
              ref={videoRef}
              className="h-72 w-full object-cover"
              muted
              playsInline
            />

            <div className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-lg border-2 border-red-400" />
          </div>

          {starting && !error && (
            <p className="mt-3 text-center text-sm text-blue-600">
              Starting camera...
            </p>
          )}

          {error && (
            <p className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <p className="mt-3 text-center text-xs text-slate-500">
            Hold the barcode inside the box. Scanning will happen automatically.
          </p>

          <button
            type="button"
            onClick={onClose}
            className="mt-4 w-full rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-900"
          >
            Close Scanner
          </button>
        </div>
      </div>
    </div>
  );
}
