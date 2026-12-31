import { toast } from "sonner";
import { creationToDocHtml } from "@/lib/greco-export";
import { presentationSchema, readData, type Kind } from "@/lib/greco-types";

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function deliver(blob: Blob, filename: string) {
  save(blob, filename);
  // Some phones drop a download that starts after a wait; the button saves it again.
  toast.success(`${filename} is ready`, {
    description: "Didn't get it?",
    action: { label: "Save again", onClick: () => save(blob, filename) },
    duration: 12_000,
  });
}

/** Draws a creation as a picture, at a page-like width so phone and computer give the same file. */
async function capture(node: HTMLElement, width: number) {
  const { toCanvas } = await import("html-to-image");
  const prev = { width: node.style.width, maxWidth: node.style.maxWidth };
  node.style.width = `${width}px`;
  node.style.maxWidth = "none";
  try {
    await document.fonts.ready;
    const w = node.offsetWidth;
    const h = node.offsetHeight;
    const pixelRatio = Math.min(2, Math.sqrt(12_000_000 / (w * h)));
    const canvas = await toCanvas(node, { pixelRatio });
    const top = node.getBoundingClientRect().top;
    const scale = canvas.width / w;
    const cuts = Array.from(
      node.querySelectorAll<HTMLElement>("[data-block]"),
      (el) => (el.getBoundingClientRect().bottom - top) * scale,
    ).sort((a, b) => a - b);
    return { canvas, cuts };
  } finally {
    node.style.width = prev.width;
    node.style.maxWidth = prev.maxWidth;
  }
}

export async function downloadPng(node: HTMLElement, name: string, width = 760) {
  const { canvas } = await capture(node, width);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("no image");
  deliver(blob, `${name}.png`);
}

/** onePage: a single page shaped like the creation (posters, certificates); otherwise A4 pages. */
export async function downloadPdf(node: HTMLElement, name: string, onePage: boolean, width = 760) {
  const { canvas, cuts } = await capture(node, width);
  const { jsPDF } = await import("jspdf");
  let pdf;
  if (onePage) {
    const w = 210;
    const h = (w * canvas.height) / canvas.width;
    pdf = new jsPDF({ unit: "mm", format: [w, h], orientation: w > h ? "landscape" : "portrait" });
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, w, h);
  } else {
    pdf = new jsPDF({ unit: "mm", format: "a4" });
    const margin = 10;
    const pageW = 190;
    const pxPerMm = canvas.width / pageW;
    const pagePx = 277 * pxPerMm;
    let y = 0;
    while (y < canvas.height - 1) {
      let end = Math.min(canvas.height, y + pagePx);
      if (end < canvas.height) {
        // Break between blocks instead of through the middle of one.
        const from = y;
        const cut = cuts.filter((c) => c > from + pagePx * 0.35 && c <= end).at(-1);
        if (cut) end = cut;
      }
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = Math.max(1, Math.ceil(end - y));
      const ctx = slice.getContext("2d");
      if (!ctx) throw new Error("no canvas");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, -y);
      if (y > 0) pdf.addPage();
      pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", margin, margin, pageW, slice.height / pxPerMm);
      y = end;
    }
  }
  deliver(pdf.output("blob"), `${name}.pdf`);
}

export function downloadDoc(kind: Kind, title: string, data: unknown, name: string) {
  const html = creationToDocHtml(kind, title, data);
  deliver(new Blob(["\ufeff", html], { type: "application/msword" }), `${name}.doc`);
}

export async function downloadPptx(title: string, data: unknown, name: string) {
  const { default: Pptx } = await import("pptxgenjs");
  const deck = readData(presentationSchema, data);
  const pptx = new Pptx();
  pptx.layout = "LAYOUT_WIDE";
  // File colours for PowerPoint, matching the app's forest green and snow white.
  const pine = "14532D";
  const snow = "F7FDF9";
  const mint = "86EFAC";
  const cover = pptx.addSlide();
  cover.background = { color: pine };
  cover.addText(title, { x: 0.8, y: 2.3, w: 11.7, h: 1.6, fontSize: 44, bold: true, color: snow, align: "center" });
  cover.addText(deck.subtitle, { x: 0.8, y: 4, w: 11.7, h: 0.8, fontSize: 22, color: mint, align: "center" });
  deck.slides.forEach((s, i) => {
    const slide = pptx.addSlide();
    slide.background = { color: snow };
    slide.addShape("rect", { x: 0, y: 0, w: 13.33, h: 1.3, fill: { color: pine } });
    slide.addText(s.title, { x: 0.6, y: 0.2, w: 12, h: 0.9, fontSize: 30, bold: true, color: snow });
    slide.addText(
      s.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
      { x: 0.8, y: 1.7, w: 11.7, h: 4.8, fontSize: 22, color: pine, valign: "top", paraSpaceAfter: 10 },
    );
    slide.addText(`${i + 2}  ·  Greco.AI`, { x: 0.6, y: 6.9, w: 12, h: 0.4, fontSize: 12, color: pine, align: "right" });
    if (s.notes) slide.addNotes(s.notes);
  });
  const blob = await pptx.write({ outputType: "blob" });
  if (!(blob instanceof Blob)) throw new Error("no file");
  deliver(blob, `${name}.pptx`);
}
