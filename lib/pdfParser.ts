import { extractTextFromImage } from "./ocrParser";

export const MAX_OCR_PAGES = 5;

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
  charCount: number;
  isLikelyScanned: boolean;
  ocrPagesScanned?: number;
}

export interface ScannedPdfOcrProgress {
  page: number;
  totalPages: number;
  pageProgress: number;
  overallProgress: number;
}

interface PdfTextItemLike {
  str: string;
  transform: number[];
  height: number;
  hasEOL: boolean;
}

function isTextItem(item: unknown): item is PdfTextItemLike {
  return (
    typeof item === "object" &&
    item !== null &&
    "str" in item &&
    typeof (item as PdfTextItemLike).str === "string"
  );
}

function formatPageText(items: unknown[]): string {
  const paragraphs: string[] = [];
  let currentLine = "";
  let lastY: number | null = null;
  let lastLineHeight = 12;
  let pendingEol = false;

  const flushLine = (addParagraphBreak: boolean) => {
    const trimmed = currentLine.trim();
    if (trimmed.length > 0) {
      paragraphs.push(trimmed);
      if (addParagraphBreak) {
        paragraphs.push("");
      }
    } else if (
      addParagraphBreak &&
      paragraphs.length > 0 &&
      paragraphs[paragraphs.length - 1] !== ""
    ) {
      paragraphs.push("");
    }
    currentLine = "";
    pendingEol = false;
  };

  for (const rawItem of items) {
    if (!isTextItem(rawItem)) continue;

    const str = rawItem.str;
    const y: number | null =
      Array.isArray(rawItem.transform) &&
      typeof rawItem.transform[5] === "number"
        ? rawItem.transform[5]
        : lastY;
    const height: number =
      typeof rawItem.height === "number" && rawItem.height > 0
        ? rawItem.height
        : lastLineHeight;

    const isEmpty = str.trim().length === 0;
    if (isEmpty) {
      if (rawItem.hasEOL) {
        pendingEol = true;
      } else if (currentLine.length > 0 && !currentLine.endsWith(" ")) {
        currentLine += " ";
      }
      continue;
    }

    if (lastY !== null && y !== null) {
      const verticalGap = Math.abs(y - lastY);
      const paragraphThreshold = Math.max(lastLineHeight, height, 10) * 1.45;

      if (verticalGap > paragraphThreshold) {
        flushLine(true);
      } else if (verticalGap > 2 || pendingEol) {
        flushLine(false);
      }
    } else if (pendingEol) {
      flushLine(false);
    }

    if (currentLine.length > 0) {
      const needsSpace =
        !currentLine.endsWith(" ") &&
        !str.startsWith(" ") &&
        !/^[,.;:!?)}\]]/.test(str);
      currentLine += needsSpace ? ` ${str}` : str;
    } else {
      currentLine = str.trimStart();
    }

    lastY = y;
    lastLineHeight = height;
    pendingEol = Boolean(rawItem.hasEOL);
  }

  flushLine(false);

  return paragraphs
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Failed to render PDF page to image."));
      }
    }, "image/png");
  });
}

export async function extractTextFromPdf(
  file: File
): Promise<PdfExtractionResult> {
  if (typeof window === "undefined") {
    throw new Error("PDF text extraction must run in the browser.");
  }

  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
  });

  try {
    const pdf = await loadingTask.promise;
    const pageCount = pdf.numPages;
    const pageTexts: string[] = [];

    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      try {
        const content = await page.getTextContent();
        const pageText = formatPageText(content.items);
        if (pageText.length > 0) {
          pageTexts.push(pageText);
        }
      } finally {
        page.cleanup();
      }
    }

    const text = pageTexts.join("\n\n").trim();
    const charCount = text.length;
    const isLikelyScanned = pageCount > 0 && text.trim().length < 50;

    return {
      text,
      pageCount,
      charCount,
      isLikelyScanned,
    };
  } finally {
    await loadingTask.destroy();
  }
}

export async function extractTextFromScannedPdf(
  file: File,
  onProgress?: (progress: ScannedPdfOcrProgress) => void
): Promise<PdfExtractionResult> {
  if (typeof window === "undefined") {
    throw new Error("Scanned PDF OCR must run in the browser.");
  }

  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
  });

  try {
    const pdf = await loadingTask.promise;
    const pageCount = pdf.numPages;
    const pagesToScan = Math.min(pageCount, MAX_OCR_PAGES);
    const pageTexts: string[] = [];

    for (let pageNumber = 1; pageNumber <= pagesToScan; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const canvas = document.createElement("canvas");

      try {
        const baseViewport = page.getViewport({ scale: 1 });
        const maxDim = Math.max(baseViewport.width, baseViewport.height, 1);
        const scale = Math.min(2.0, 2200 / maxDim);
        const viewport = page.getViewport({ scale });

        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));

        await page.render({ canvas, viewport }).promise;
        const pageBlob = await canvasToPngBlob(canvas);

        const pageText = await extractTextFromImage(pageBlob, (pageProgress) => {
          const overallProgress = Math.round(
            ((pageNumber - 1 + pageProgress / 100) / pagesToScan) * 100
          );
          onProgress?.({
            page: pageNumber,
            totalPages: pagesToScan,
            pageProgress,
            overallProgress,
          });
        });

        if (pageText.length > 0) {
          pageTexts.push(pageText);
        }
      } finally {
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }
    }

    const text = pageTexts.join("\n\n").trim();
    const charCount = text.length;

    return {
      text,
      pageCount,
      charCount,
      isLikelyScanned: pageCount > 0 && text.trim().length < 50,
      ocrPagesScanned: pagesToScan,
    };
  } finally {
    await loadingTask.destroy();
  }
}
