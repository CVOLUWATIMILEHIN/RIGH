import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import GlobalErrorBoundary from './components/GlobalErrorBoundary.tsx';
import { containsSensitiveConsoleData } from './lib/errorMask.ts';
import './index.css';

// Mask unhandled browser errors, rejections, and sensitive console diagnostics
if (typeof window !== "undefined") {
  window.addEventListener("unhandledrejection", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  window.addEventListener("error", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  const originalError = console.error;
  console.error = function (...args) {
    const errorStr = args.map(arg => {
      if (arg instanceof Error) {
        return arg.stack || arg.message;
      }
      if (typeof arg === "object" && arg !== null) {
        try { return JSON.stringify(arg); } catch { return String(arg); }
      }
      return String(arg);
    }).join(" ");

    if (
      containsSensitiveConsoleData(errorStr) ||
      (errorStr.includes("@firebase/firestore") && 
       (errorStr.includes("Disconnecting idle stream") || 
        errorStr.includes("CANCELLED") || 
        errorStr.includes("Timed out waiting for new targets") || 
        errorStr.includes("Listen' stream") ||
        errorStr.includes("GrpcConnection"))) ||
      errorStr.toLowerCase().includes("websocket") ||
      errorStr.toLowerCase().includes("vite") ||
      errorStr.toLowerCase().includes("hmr") ||
      errorStr.toLowerCase().includes("closed without opened")
    ) {
      return;
    }
    originalError.call(console, "[Notice] An operation could not be completed.");
  };

  const originalWarn = console.warn;
  console.warn = function (...args) {
    const warnStr = args.map(arg => {
      if (arg instanceof Error) {
        return arg.stack || arg.message;
      }
      if (typeof arg === "object" && arg !== null) {
        try { return JSON.stringify(arg); } catch { return String(arg); }
      }
      return String(arg);
    }).join(" ");

    if (
      containsSensitiveConsoleData(warnStr) ||
      (warnStr.includes("@firebase/firestore") && 
       (warnStr.includes("Disconnecting idle stream") || 
        warnStr.includes("CANCELLED") || 
        warnStr.includes("Timed out waiting for new targets") || 
        warnStr.includes("Listen' stream") ||
        warnStr.includes("GrpcConnection"))) ||
      warnStr.toLowerCase().includes("websocket") ||
      warnStr.toLowerCase().includes("vite") ||
      warnStr.toLowerCase().includes("hmr") ||
      warnStr.toLowerCase().includes("closed without opened")
    ) {
      return;
    }
    originalWarn.apply(console, args);
  };
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GlobalErrorBoundary>
      <App />
    </GlobalErrorBoundary>
  </StrictMode>,
);
