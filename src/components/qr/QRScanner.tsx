import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, Image as ImageIcon, RefreshCw, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { playScanSuccessSound } from '../../lib/sound';
import { motion } from 'motion/react';

interface QRScannerProps {
  onScanSuccess: (scannedText: string) => void;
  onClose?: () => void;
}

export const QRScanner: React.FC<QRScannerProps> = ({ onScanSuccess, onClose }) => {
  const [scannerMode, setScannerMode] = useState<'camera' | 'upload'>('camera');
  const [errorState, setErrorState] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState<boolean>(false);
  const [cameraLoading, setCameraLoading] = useState<boolean>(true);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const startCameraScanner = async () => {
    setErrorState(null);
    setPermissionDenied(false);
    setCameraLoading(true);

    try {
      if (html5QrCodeRef.current) {
        try {
          await html5QrCodeRef.current.stop();
        } catch {
          // ignore
        }
      }

      const qrCode = new Html5Qrcode('qr-reader-container', {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });
      html5QrCodeRef.current = qrCode;

      const cameras = await Html5Qrcode.getCameras();
      if (!cameras || cameras.length === 0) {
        setErrorState('No video input camera detected on this device. You can upload an image of the QR code instead.');
        setCameraLoading(false);
        return;
      }

      // Prefer back camera if mobile
      const cameraIdOrConfig = { facingMode: 'environment' };

      await qrCode.start(
        cameraIdOrConfig,
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          setIsScanning(false);
          // Play subtle feedback chime
          playScanSuccessSound();
          // Stop camera and notify
          qrCode.stop().then(() => {
            onScanSuccess(decodedText);
          }).catch(() => {
            onScanSuccess(decodedText);
          });
        },
        (errorMessage) => {
          // Frame parse error - normal during continuous scanning
        }
      );

      setCameraLoading(false);
      setIsScanning(true);
    } catch (err: unknown) {
      console.error('QR Scanner init failed:', err);
      setCameraLoading(false);
      const str = String(err);
      if (str.toLowerCase().includes('permission') || str.toLowerCase().includes('notallowed')) {
        setPermissionDenied(true);
        setErrorState('Camera access was denied. Please allow camera permissions in your browser or switch to image upload.');
      } else {
        setErrorState('Could not initialize camera feed. Please check device camera settings or use image upload.');
      }
    }
  };

  useEffect(() => {
    if (scannerMode === 'camera') {
      startCameraScanner();
    }
    return () => {
      if (html5QrCodeRef.current) {
        try {
          html5QrCodeRef.current.stop().catch(() => {});
        } catch {
          // ignore
        }
      }
    };
  }, [scannerMode]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorState(null);
    try {
      const qrCode = new Html5Qrcode('qr-reader-container-fallback', {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });
      const decodedResult = await qrCode.scanFile(file, true);
      if (decodedResult) {
        playScanSuccessSound();
        onScanSuccess(decodedResult);
      } else {
        setErrorState('No readable QR code found in this image. Please ensure the QR is clear and well-lit.');
      }
    } catch (err) {
      setErrorState('Could not detect a valid DPS QR code in the uploaded image.');
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl relative">
      {onClose && (
        <button
          type="button"
          onClick={() => {
            if (html5QrCodeRef.current && isScanning) {
              html5QrCodeRef.current.stop().catch(() => {});
            }
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Close scanner"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      {/* Scanner Mode Toggle with sliding reshaping indicator */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 mb-4 relative">
        <button
          type="button"
          onClick={() => setScannerMode('camera')}
          className={`relative flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer select-none ${
            scannerMode === 'camera'
              ? 'text-white'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          {scannerMode === 'camera' && (
            <motion.div
              layoutId="scannerModeTab"
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 30,
              }}
              className="absolute inset-0 bg-blue-600 rounded-xl shadow-md shadow-blue-600/25 pointer-events-none"
            />
          )}
          <span className={`relative z-10 flex items-center gap-1.5 ${scannerMode === 'camera' ? 'text-white [&_svg]:stroke-white' : ''}`}>
            <Camera className="w-4 h-4" />
            <span>Live Camera</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (html5QrCodeRef.current && isScanning) {
              html5QrCodeRef.current.stop().catch(() => {});
            }
            setScannerMode('upload');
          }}
          className={`relative flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer select-none ${
            scannerMode === 'upload'
              ? 'text-white'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          {scannerMode === 'upload' && (
            <motion.div
              layoutId="scannerModeTab"
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 30,
              }}
              className="absolute inset-0 bg-blue-600 rounded-xl shadow-md shadow-blue-600/25 pointer-events-none"
            />
          )}
          <span className={`relative z-10 flex items-center gap-1.5 ${scannerMode === 'upload' ? 'text-white [&_svg]:stroke-white' : ''}`}>
            <ImageIcon className="w-4 h-4" />
            <span>Upload QR Image</span>
          </span>
        </button>
      </div>

      {scannerMode === 'camera' ? (
        <div className="w-full flex flex-col items-center">
          <div className="relative w-full aspect-square max-w-[280px] bg-slate-950 rounded-2xl overflow-hidden border-2 border-slate-700 shadow-inner flex items-center justify-center">
            {cameraLoading && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-900/90 text-white p-4 text-center">
                <RefreshCw className="w-8 h-8 animate-spin text-blue-400 mb-2" />
                <p className="text-xs font-medium">Requesting camera access...</p>
                <p className="text-[11px] text-slate-400 mt-1">Please approve permissions if prompted</p>
              </div>
            )}

            {/* Target container for Html5Qrcode video */}
            <div id="qr-reader-container" className="w-full h-full object-cover" />

            {/* Scanning HUD overlay */}
            {!cameraLoading && !errorState && (
              <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center p-6">
                <div className="w-48 h-48 border-2 border-blue-400/80 rounded-xl relative">
                  <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-blue-500 -mt-1 -ml-1" />
                  <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-blue-500 -mt-1 -mr-1" />
                  <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-blue-500 -mb-1 -ml-1" />
                  <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-blue-500 -mb-1 -mr-1" />
                  <div className="w-full h-0.5 bg-blue-400 shadow-[0_0_8px_#38bdf8] animate-[bounce_2s_infinite] opacity-75 mt-20" />
                </div>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 text-center mt-3">
            Align the DPS item sticker QR code inside the box to automatically inspect item status.
          </p>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center p-6 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800/30 text-center">
          <ImageIcon className="w-12 h-12 text-slate-400 mb-3" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Select an image with a QR code
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Supports PNG, JPG, or WEBP photos of school items
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-md shadow-blue-600/20"
          >
            Browse Photo
          </button>
          <div id="qr-reader-container-fallback" className="hidden" />
        </div>
      )}

      {errorState && (
        <div className="mt-4 w-full p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 flex items-start gap-2.5 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Scanner Notice</p>
            <p className="mt-0.5 opacity-90">{errorState}</p>
            {permissionDenied && (
              <button
                type="button"
                onClick={() => startCameraScanner()}
                className="mt-2 text-xs font-bold underline flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Try Again
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
