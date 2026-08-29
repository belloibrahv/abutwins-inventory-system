'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { extractImeiFromScan } from '@abutwins/validation';

type Detector = {
  detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>>;
};

function createDetector(): Detector | null {
  const Ctor = (typeof window !== 'undefined' && (window as unknown as { BarcodeDetector?: new (o?: { formats?: string[] }) => Detector }).BarcodeDetector) || null;
  if (!Ctor) return null;
  try {
    return new Ctor({ formats: ['qr_code', 'code_128', 'code_39', 'data_matrix', 'ean_13', 'ean_8'] });
  } catch {
    try {
      return new Ctor();
    } catch {
      return null;
    }
  }
}

export function ImeiScanButton({
  onScan,
  disabled,
}: {
  onScan: (imei: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const runningRef = useRef(false);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    runningRef.current = true;
    setError(null);

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const detector = createDetector();
        const loop = async () => {
          if (!runningRef.current || !videoRef.current) return;
          if (detector && videoRef.current.readyState >= 2) {
            try {
              const codes = await detector.detect(videoRef.current);
              for (const code of codes) {
                const imei = extractImeiFromScan(code.rawValue || '');
                if (imei) {
                  onScanRef.current(imei);
                  setOpen(false);
                  return;
                }
              }
            } catch {
              /* detector unsupported for this frame */
            }
          }
          requestAnimationFrame(() => void loop());
        };
        void loop();
      } catch {
        setError('Camera permission denied. Use a USB scanner or type the IMEI.');
      }
    };

    void start();
    return () => {
      cancelled = true;
      runningRef.current = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="px-3 py-3 rounded-xl border border-brand-gray-300 bg-white hover:bg-brand-gray-50 text-brand-charcoal disabled:opacity-40"
        title="Scan IMEI with camera"
      >
        <Camera className="w-4 h-4" />
      </button>
      {open && (
        <div className="fixed inset-0 z-[80] bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-brand-gray-100">
              <p className="text-sm font-bold">Camera IMEI scan</p>
              <button type="button" onClick={() => setOpen(false)} className="p-1 rounded-lg hover:bg-brand-gray-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black aspect-[3/4]">
              <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
            </div>
            <p className="text-[11px] text-brand-gray-500 p-3">
              {error || 'Point the rear camera at a QR or Code 128 IMEI label. 15-digit numbers are extracted automatically.'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
