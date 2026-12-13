/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const MAX_RECEIPT_FILE_BYTES = 5 * 1024 * 1024; // 5MB
const FIRESTORE_SAFE_INLINE_CHAR_LIMIT = 700_000; // Keep Firestore doc well under 1 MiB limit

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isPdfReceiptValue(value?: string | null): boolean {
  if (!value) return false;
  const v = value.toLowerCase();
  return v.startsWith("data:application/pdf") || v.endsWith(".pdf");
}

/**
 * Compresses an image file in-browser using HTML5 Canvas.
 * Produces a lightweight JPEG base64 Data URL suitable for Firestore document storage.
 */
export async function compressImageFile(
  file: File,
  maxDimension: number = 1024,
  quality: number = 0.75
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please upload a valid image file (PNG, JPG, JPEG, or WEBP)."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          resolve(String(reader.result));
          return;
        }

        // Fill background white in case of transparent PNGs
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read uploaded file."));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });
}

/**
 * Validates and prepares an Image or PDF payment evidence file (strictly max 5MB).
 * Small files are returned as inline Data URLs; larger PDFs (> ~500KB) are uploaded
 * to the backend receipt endpoint so the Firestore registration document stays under 1 MiB.
 */
export async function processPaymentEvidenceFile(file: File): Promise<{
  receiptUrl: string;
  isPdf: boolean;
  fileSizeLabel: string;
}> {
  if (file.size > MAX_RECEIPT_FILE_BYTES) {
    throw new Error("Evidence of payment must not be more than 5MB. Please select a smaller image or PDF file.");
  }

  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const isImage = file.type.startsWith("image/");

  if (!isPdf && !isImage) {
    throw new Error("Please upload a valid evidence of payment: Image (JPG, PNG, WEBP) or PDF (max 5MB).");
  }

  const fileSizeLabel = formatFileSize(file.size);
  let dataUrl = "";

  if (isImage) {
    dataUrl = await compressImageFile(file, 1024, 0.75);
  } else {
    dataUrl = await readFileAsDataUrl(file);
    if (dataUrl.startsWith("data:application/octet-stream")) {
      dataUrl = dataUrl.replace("data:application/octet-stream", "data:application/pdf");
    }
  }

  if (dataUrl.length <= FIRESTORE_SAFE_INLINE_CHAR_LIMIT) {
    return {
      receiptUrl: dataUrl,
      isPdf,
      fileSizeLabel
    };
  }

  // Larger file (up to 5MB PDF): store securely on server and return URL reference for Firestore
  const resp = await fetch("/api/smd/upload-receipt", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataUrl })
  });

  const result = await resp.json().catch(() => ({}));
  if (!resp.ok || !result?.url) {
    throw new Error(result?.error || "Failed to upload payment evidence. Please ensure file is under 5MB.");
  }

  return {
    receiptUrl: result.url,
    isPdf,
    fileSizeLabel
  };
}
