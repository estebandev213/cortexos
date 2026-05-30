// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require("pdf-parse/lib/pdf-parse") as (
  buffer: Buffer,
) => Promise<{ text: string }>;

const MIN_CHARS = 50;

export async function extractFromText(content: string): Promise<string> {
  const trimmed = content.trim();
  if (trimmed.length < MIN_CHARS) {
    throw new Error(`Text must be at least ${MIN_CHARS} characters`);
  }
  return trimmed;
}

export async function extractFromUrl(url: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new Error(`Failed to fetch URL: ${String(err)}`);
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch URL: HTTP ${response.status}`);
  }

  const html = await response.text();

  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

  if (text.length < MIN_CHARS) {
    throw new Error(`Extracted content is too short (less than ${MIN_CHARS} characters)`);
  }

  return text;
}

export async function extractFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  let text: string;
  try {
    const result = await pdfParse(buffer);
    text = result.text.trim();
  } catch (err) {
    throw new Error(`Failed to parse PDF: ${String(err)}`);
  }

  if (text.length < MIN_CHARS) {
    throw new Error(`PDF text content is too short (less than ${MIN_CHARS} characters)`);
  }

  return text;
}
