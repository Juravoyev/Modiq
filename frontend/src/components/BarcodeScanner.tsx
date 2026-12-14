import { useEffect, useRef, useState } from "react";

import { Icon } from "./Icon";

interface Detector { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> }
declare global {
  interface Window { BarcodeDetector?: new (opts: { formats: string[] }) => Detector }
}

const FORMATS = ["code_128", "ean_13", "ean_8", "upc_a", "upc_e", "code_39", "qr_code"];

/**
 * Telefon yoki noutbuk kamerasi bilan shtrix-kod o'qish.
 * Brauzerda BarcodeDetector bo'lsa (Chrome, Android) o'shani, bo'lmasa ZXing kutubxonasini ishlatadi.
 * Oyna yopilmaguncha ketma-ket skaner qilish mumkin: bir xil kod 2 soniya ichida qayta o'qilmaydi.
 */
export function BarcodeScanner({ onDetect, onClose }: { onDetect: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectRef = useRef(onDetect);
  onDetectRef.current = onDetect;
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let stopped = false;
    let stop = () => {};
    let prev = { code: "", at: 0 };

    function found(code: string) {
      const now = Date.now();
      if (code === prev.code && now - prev.at < 2000) return;
      prev = { code, at: now };
      navigator.vibrate?.(60);
      setLast(code);
      setFlash(true);
      setTimeout(() => setFlash(false), 250);
      onDetectRef.current(code);
    }

    async function start() {
      const video = videoRef.current!;
      const constraints = { video: { facingMode: "environment" } };
      if (window.BarcodeDetector) {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        video.srcObject = stream;
        await video.play();
        const detector = new window.BarcodeDetector({ formats: FORMATS });
        let timer = 0;
        const tick = async () => {
          if (stopped) return;
          try {
            const codes = await detector.detect(video);
            if (codes[0]) found(codes[0].rawValue);
          } catch { /* kadr hali tayyor emas */ }
          timer = window.setTimeout(tick, 200);
        };
        tick();
        stop = () => { clearTimeout(timer); stream.getTracks().forEach((t) => t.stop()); };
      } else {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        if (stopped) return;
        const controls = await new BrowserMultiFormatReader().decodeFromConstraints(constraints, video, (result) => {
          if (result) found(result.getText());
        });
        if (stopped) return controls.stop();
        stop = () => controls.stop();
      }
    }

    start().catch((e: Error) => {
      setError(e.name === "NotAllowedError"
        ? "Kameraga ruxsat berilmadi. Brauzer sozlamalarida kameraga ruxsat bering."
        : e.name === "NotFoundError" ? "Kamera topilmadi." : "Kamerani ochib bo'lmadi.");
    });
    return () => { stopped = true; stop(); };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="scanner" role="dialog" aria-modal="true" aria-label="Shtrix-kodni skaner qilish">
      <div className="scanner-box">
        <div className="spread">
          <b>Shtrix-kodni kameraga tuting</b>
          <button className="icon-btn" onClick={onClose} aria-label="Yopish"><Icon name="x" size={18} /></button>
        </div>
        {error ? <div className="alert alert-error">{error}</div> : (
          <div className={`scanner-view ${flash ? "flash" : ""}`}>
            <video ref={videoRef} muted playsInline />
            <span className="scanner-frame" aria-hidden="true" />
          </div>
        )}
        <div className="muted center" aria-live="polite">
          {last ? <>O'qildi: <b className="num">{last}</b>. Keyingi tovarni skaner qiling.</> : "Kod ramka ichida bo'lsin."}
        </div>
        <button className="btn btn-primary" onClick={onClose}>Tayyor</button>
      </div>
    </div>
  );
}
