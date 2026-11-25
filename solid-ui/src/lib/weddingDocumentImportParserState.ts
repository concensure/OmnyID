// @locs-version: 1.0
import {
  WEDDING_IMPORT_MAX_TEXT_BYTES,
  type WeddingImportDeclaredKind,
  type WeddingImportFileInput,
  type WeddingImportUploadReceipt,
} from "@/lib/weddingImportSynthesisState";

const PDF_WORKER_SRC = `${import.meta.env?.BASE_URL ?? "/"}pdf.worker.min.mjs`;
const MAX_PDF_PAGES = 50;

function compactLines(lines: readonly string[]): string {
  return lines.map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
}

export function weddingDocumentImportKind(file: Pick<File, "name" | "type">): "pdf" | "docx" | "legacy_word" | null {
  const name = file.name.toLowerCase();
  const mime = file.type.toLowerCase();
  if (name.endsWith(".pdf") || mime === "application/pdf") return "pdf";
  if (name.endsWith(".docx") || mime.includes("wordprocessingml.document")) return "docx";
  if (name.endsWith(".doc") || mime === "application/msword") return "legacy_word";
  return null;
}

async function pdfText(file: File): Promise<{ text: string; warnings: string[] }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pageLimit = Math.min(pdf.numPages, MAX_PDF_PAGES);
  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= pageLimit; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const line = compactLines(content.items.map((item) => (
      item && typeof item === "object" && "str" in item && typeof item.str === "string" ? item.str : ""
    )));
    if (line) pages.push(line);
  }
  return {
    text: pages.join("\n"),
    warnings: [
      pdf.numPages > pageLimit ? `Only the first ${MAX_PDF_PAGES} PDF pages were extracted for review.` : null,
      pages.length === 0 ? "No selectable PDF text was found. Keep the original and run OCR before importing rows." : null,
    ].filter((value): value is string => Boolean(value)),
  };
}

async function docxText(file: File): Promise<{ text: string; warnings: string[] }> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return {
    text: compactLines(result.value.split(/\r?\n/)),
    warnings: result.messages.length > 0
      ? [`Word extraction reported ${result.messages.length} formatting note${result.messages.length === 1 ? "" : "s"}; verify the reviewed rows against the original.`]
      : [],
  };
}

export async function weddingDocumentImportInputFromBrowserFile(
  file: File,
  uploadReceipt: WeddingImportUploadReceipt | null = null,
  declaredKind: WeddingImportDeclaredKind | null = null,
): Promise<WeddingImportFileInput | null> {
  const kind = weddingDocumentImportKind(file);
  if (!kind) return null;
  const base = {
    name: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    lastModified: file.lastModified,
    sourceKind: "text" as const,
    uploadReceipt,
    declaredKind,
  };
  if (file.size > WEDDING_IMPORT_MAX_TEXT_BYTES) return {
    ...base,
    text: "",
    parserWarningLabels: [`Document extraction is capped at ${Math.round(WEDDING_IMPORT_MAX_TEXT_BYTES / 1_000_000)} MB. The original remains saved for a supported server parser.`],
  };
  if (kind === "legacy_word") return {
    ...base,
    text: "",
    parserWarningLabels: ["Legacy .doc files are retained but not interpreted in the browser. Save as DOCX or PDF, then review the extracted rows."],
  };
  try {
    const parsed = kind === "pdf" ? await pdfText(file) : await docxText(file);
    return {
      ...base,
      text: parsed.text,
      parserName: kind === "pdf" ? "browser_pdfjs_text" : "browser_mammoth_docx",
      parserWarningLabels: parsed.warnings,
    };
  } catch {
    return {
      ...base,
      text: "",
      parserWarningLabels: [`${kind === "pdf" ? "PDF" : "Word"} text could not be extracted in this browser. The original remains available for review.`],
    };
  }
}
