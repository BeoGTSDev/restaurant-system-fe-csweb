"use client";
import { useEffect, useRef, useState } from "react";
import { tr } from "../i18n";
import type { Language } from "../i18n";
import { languages } from "../copy";
import jsQR from "jsqr";
import ThemeSwitcher from "../../../components/theme/ThemeSwitcher";


export default function QrScanner({ error, onScan, onRetry }: { error: string; onScan: (value: string) => void; onRetry: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [scanLanguage, setScanLanguage] = useState<Language>("en");
  const [cameraAttempt, setCameraAttempt] = useState(0);
  const [manualOpen, setManualOpen] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer = 0;
    let stopped = false;
    // Screen action: creates or starts start. It reads page state, may call the backend, and updates the UI state.
    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        // Screen action: runs the detector step. It reads page state, may call the backend, and updates the UI state.
        const Detector = (window as unknown as { BarcodeDetector?: new (options: { formats: string[] }) => { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
        const detector = Detector ? new Detector({ formats: ["qr_code"] }) : null;
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });
        // Screen action: runs the scan step. It reads page state, may call the backend, and updates the UI state.
        const scan = async () => {
          if (stopped || !videoRef.current) return;
          try {
            let value = "";
            if (detector) {
              const codes = await detector.detect(videoRef.current);
              value = codes[0]?.rawValue || "";
            } else if (context && videoRef.current.videoWidth && videoRef.current.videoHeight) {
              const video = videoRef.current;
              const maxWidth = 720;
              const scale = Math.min(1, maxWidth / video.videoWidth);
              canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
              canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
              context.drawImage(video, 0, 0, canvas.width, canvas.height);
              const frame = context.getImageData(0, 0, canvas.width, canvas.height);
              value = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: "attemptBoth" })?.data || "";
            }
            if (value) {
              stopped = true;
              onScan(value);
              return;
            }
          } catch { /* continue scanning the next frame */ }
          timer = window.setTimeout(scan, 250);
        };
        scan();
      } catch {
        setCameraError(tr(scanLanguage, "cameraRequired"));
      }
    };
    start();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [onScan, scanLanguage, cameraAttempt]);

  const retryScan = () => {
    setCameraError("");
    setManualOpen(false);
    onRetry();
    setCameraAttempt(value => value + 1);
  };

  const scanIssue = error || cameraError;

  return <main className="scannerPage">
    <div className="scannerTheme"><ThemeSwitcher /></div>
    <section className="scannerCard">
      <select className="scannerLanguage" value={scanLanguage} onChange={event => setScanLanguage(event.target.value as Language)} aria-label={tr(scanLanguage, "chooseLanguage")}>
        {languages.map(item => <option value={item.code} key={item.code}>{item.label}</option>)}
      </select>
      <div className="scannerBrand">ML</div>
      <p className="eyebrow">MAISON LUCAS · {tr(scanLanguage, "tableOrdering")}</p>
      <h1>{tr(scanLanguage, "scanTitle")}</h1>
      <p>{tr(scanLanguage, "scanText")}</p>
      <div className="cameraFrame">
        <video ref={videoRef} muted playsInline />
        <div className="scanCorners" />
        <span>{tr(scanLanguage, "placeQr")}</span>
      </div>
      <button className="manualEntryButton" type="button" onClick={() => setManualOpen(value => !value)}>{tr(scanLanguage, "manualEntry")}</button>
      {manualOpen && <div className="manualQr"><input value={manualCode} onChange={event => setManualCode(event.target.value)} placeholder={tr(scanLanguage, "tableCode")} /><button onClick={() => manualCode.trim() && onScan(manualCode.trim())}>{tr(scanLanguage, "joinTable")}</button></div>}
    </section>
    {scanIssue && <div className="scanIssueOverlay" role="presentation">
      <section className="scanIssueDialog" role="alertdialog" aria-modal="true">
        <span className="scanIssueIcon">!</span>
        <p className="eyebrow">MAISON LUCAS</p>
        <h2>{scanIssue}</h2>
        <div>
          <button type="button" className="scanRetryButton" onClick={retryScan}>{tr(scanLanguage, "scanAgain")}</button>
          <button type="button" className="scanManualButton" onClick={() => { setCameraError(""); onRetry(); setManualOpen(true); }}>{tr(scanLanguage, "manualEntry")}</button>
        </div>
      </section>
    </div>}
  </main>;
}
