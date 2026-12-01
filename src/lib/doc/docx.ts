// 블록 → Word(DOCX) 파일. 라이브러리는 버튼을 누를 때만 불러온다.
import type { Block } from "./blocks";

const FONT = "맑은 고딕";

export async function blocksToDocx(blocks: Block[]): Promise<Blob> {
  const d = await import("docx");
  const { AlignmentType, BorderStyle, HeightRule, Paragraph, Table, TableCell, TableRow, TextRun, VerticalAlign, WidthType } = d;

  const run = (text: string, opts: { bold?: boolean; size?: number } = {}) =>
    new TextRun({ text, bold: opts.bold, size: opts.size ?? 22, font: FONT });

  const para = (text: string, opts: { level?: number; bold?: boolean; size?: number; align?: "center" | "right"; after?: number } = {}) =>
    new Paragraph({
      children: [run(text, opts)],
      alignment: opts.align === "center" ? AlignmentType.CENTER : opts.align === "right" ? AlignmentType.RIGHT : undefined,
      indent: opts.level ? { left: opts.level * 340 } : undefined,
      spacing: { after: opts.after ?? 80, line: 300 },
    });

  const border = { style: BorderStyle.SINGLE, size: 4, color: "808080" };
  const borders = { top: border, bottom: border, left: border, right: border };
  const cell = (text: string, opts: { head?: boolean; height?: number } = {}) =>
    new TableCell({
      borders,
      verticalAlign: VerticalAlign.CENTER,
      shading: opts.head ? { fill: "EEF2F7" } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: text.split("\n").map(
        (t) => new Paragraph({ children: [run(t, { bold: opts.head, size: 20 })], alignment: opts.head ? AlignmentType.CENTER : undefined }),
      ),
    });

  const children: (InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[] = [];
  for (const b of blocks) {
    switch (b.t) {
      case "title":
        children.push(para(b.text, { bold: true, size: 32, align: "center", after: 360 }));
        break;
      case "heading":
        children.push(new Paragraph({ children: [run(b.text, { bold: true, size: 24 })], spacing: { before: 240, after: 120 } }));
        break;
      case "line":
        children.push(para(b.text, { level: b.level }));
        break;
      case "table":
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ tableHeader: true, children: b.head.map((h) => cell(h, { head: true })) }),
              ...b.rows.map((r) => new TableRow({ children: b.head.map((_, i) => cell(r[i] ?? "")) })),
            ],
          }),
          para("", { after: 120 }),
        );
        break;
      case "photos": {
        const rows: InstanceType<typeof TableRow>[] = [];
        for (let i = 0; i < b.count; i += 2) {
          const idx = [i, i + 1].filter((n) => n < b.count);
          rows.push(
            new TableRow({
              height: { value: 3000, rule: HeightRule.ATLEAST },
              children: idx.map((n) => cell(`사진 ${n + 1}`)),
            }),
            new TableRow({ children: idx.map((n) => cell(b.captions?.[n] || "사진 설명")) }),
          );
        }
        if (rows.length) children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }), para(""));
        break;
      }
      case "center":
        children.push(para(b.text, { align: "center", bold: b.bold }));
        break;
      case "right":
        children.push(para(b.text, { align: "right", bold: b.bold, size: b.bold ? 26 : 22 }));
        break;
      case "cut":
        children.push(para("✂ - - - - - - - - - - - - - - 절 취 선 - - - - - - - - - - - - - -", { align: "center", size: 18, after: 240 }));
        break;
      case "blank":
        children.push(para(""));
        break;
    }
  }

  const doc = new d.Document({
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{ properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children }],
  });
  return d.Packer.toBlob(doc);
}

export async function downloadDocx(filename: string, blocks: Block[]) {
  const blob = await blocksToDocx(blocks);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename.replace(/[\\/:*?"<>|]/g, "_") || "문서"}.docx`;
  a.click();
  URL.revokeObjectURL(url);
}
