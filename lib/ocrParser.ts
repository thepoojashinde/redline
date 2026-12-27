function normalizeOcrText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractTextFromImage(
  file: File | Blob,
  onProgress?: (progress: number) => void
): Promise<string> {
  if (typeof window === "undefined") {
    throw new Error("OCR extraction must run in the browser.");
  }

  const { createWorker } = await import("tesseract.js");

  let highestReported = 0;
  const reportProgress = (value: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    if (clamped >= highestReported) {
      highestReported = clamped;
      onProgress?.(clamped);
    }
  };

  reportProgress(0);

  const worker = await createWorker("eng", undefined, {
    logger: (message) => {
      if (typeof message.progress !== "number") return;

      if (message.status === "recognizing text") {
        reportProgress(10 + message.progress * 89);
      } else {
        // Keep initialization feedback gentle and monotonic before recognition starts.
        reportProgress(Math.min(10, message.progress * 10));
      }
    },
  });

  try {
    const result = await worker.recognize(file);
    reportProgress(100);
    return normalizeOcrText(result.data.text ?? "");
  } finally {
    await worker.terminate();
  }
}
