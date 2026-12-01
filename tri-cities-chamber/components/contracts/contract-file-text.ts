/*
 * Pulls the plain text out of an uploaded contract, in the browser (nothing is
 * sent anywhere). PDFs use pdf.js; Word .docx files use mammoth. Both are
 * loaded only when a file is chosen, so they do not slow down the page.
 * The text then goes to readContractText in lib/planner/contract-reader.ts.
 */

/** Thrown when the file type cannot be read, with a message to show people. */
export class UnreadableFileError extends Error {}

/** Reads every page of a PDF and joins the text, keeping line breaks. */
async function pdfText(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  // pdf.js does the heavy work in a web worker; point it at the worker file.
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const task = pdfjs.getDocument({ data });
  const doc = await task.promise;
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) {
      if ("str" in item) text += item.str + (item.hasEOL ? "\n" : "");
    }
    pages.push(text);
  }
  await task.destroy();
  return pages.join("\n");
}

/** Reads the text of a Word .docx file. */
async function docxText(data: ArrayBuffer): Promise<string> {
  const mammoth = (await import("mammoth")).default;
  const { value } = await mammoth.extractRawText({ arrayBuffer: data });
  return value;
}

/**
 * The text inside a contract file. Throws UnreadableFileError for file types
 * we cannot read (such as old .doc files).
 */
export async function contractFileText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const data = await file.arrayBuffer();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return pdfText(data);
  if (name.endsWith(".docx")) return docxText(data);
  throw new UnreadableFileError(
    "Only PDF and Word (.docx) files can be read. Older .doc files are not supported, so the fields were guessed from the file name."
  );
}
