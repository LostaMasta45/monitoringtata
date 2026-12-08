import { crc32 } from "node:zlib";
import { formatDate, todayWib, type Project } from "@/lib/domain";
import { reportCells, reportColumns, reportSummary, reportText } from "@/lib/report-data";

const WIDTH = 1440;
const HEIGHT = 1120;
const MARGIN = 44;
const LINE = 21;
const widths = [204, 396, 180, 234, 180, 158];
const escape = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

function wrap(value: string, width: number, fontSize = 15): string[] {
  // Conservative glyph widths leave room for the widest letters in report fonts.
  const units = (text: string) => [...text].reduce((sum, c) => sum + (/[MW@%]/.test(c) ? 0.95 : /[ilI.,:; ']/.test(c) ? 0.3 : /[^\u0000-\u00FF]/.test(c) ? 1 : 0.62), 0) * fontSize;
  return reportText(value).split("\n").flatMap((paragraph) => {
    const lines: string[] = [];
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      if (line && units(line + " " + word) > width) { lines.push(line); line = ""; }
      for (const c of word) {
        if (units(line + c) > width && line) { lines.push(line); line = ""; }
        line += c;
      }
      line += " ";
    }
    lines.push(line.trimEnd());
    return lines;
  });
}

type ImageRow = { cells: string[][]; height: number; continued: boolean };
type ImagePage = { rows: ImageRow[]; top: number };

export class ImageReportTooLarge extends Error { name = "ImageReportTooLarge"; }

export function reportSvgPages(projects: Project[], subtotal: string, summary: string, plants: Map<string, string>) {
  const today = todayWib();
  const scope = wrap(summary, WIDTH - MARGIN * 2, 15);
  const headerBottom = 120 + scope.length * LINE;
  const tableTop = headerBottom + 106;
  const bodyTop = tableTop + 42;
  const bodyEnd = HEIGHT - 85;
  const available = bodyEnd - bodyTop;
  const pages: ImagePage[] = [{ rows: [], top: bodyTop }];
  for (const project of projects) {
    const cells = reportCells(project, today, plants).map((cell, i) => wrap(cell, widths[i] - 24));
    let offset = 0;
    const lines = Math.max(...cells.map((cell) => cell.length));
    while (offset < lines) {
      let page = pages[pages.length - 1];
      let room = bodyEnd - page.top;
      if (room < 76) { page = { rows: [], top: bodyTop }; pages.push(page); room = available; }
      const count = Math.min(lines - offset, Math.floor((room - 24) / LINE));
      const continued = offset > 0;
      const chunk = cells.map((cell, i) => i === 0 && offset >= cell.length ? wrap("Lanjutan: " + project.po_number, widths[0] - 24).slice(0, count) : cell.slice(offset, offset + count));
      const height = Math.max(2, count) * LINE + 24;
      page.rows.push({ cells: chunk, height, continued });
      page.top += height;
      offset += count;
      if (pages.length > 120) throw new ImageReportTooLarge("Laporan gambar melebihi 120 halaman. Persempit filter atau gunakan PDF/CSV.");
    }
  }
  const metrics = reportSummary(projects, subtotal);
  const text = (x: number, y: number, value: string, size = 15, color = "#334155", weight = 400, anchor = "start") =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}" text-anchor="${anchor}">${escape(value)}</text>`;

  return pages.map((page, index) => {
    const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}"><rect width="100%" height="100%" fill="white"/><g font-family="Arial, Helvetica, sans-serif">`,
      `<rect x="44" y="35" width="64" height="48" rx="10" fill="#17263D"/>`,text(76,66,"AJM",20,"#FFFFFF",700,"middle"),
      text(126,64,"Laporan Monitoring PO",29,"#17263D",700),text(WIDTH-MARGIN,58,formatDate(today)+" | WIB",14,"#536176",400,"end")];
    scope.forEach((line, i) => parts.push(text(MARGIN,108+i*LINE,line,15,"#536176")));
    metrics.forEach((metric,i) => {
      const x=MARGIN+i*342;
      parts.push(`<rect x="${x}" y="${headerBottom}" width="326" height="84" rx="10" fill="#F5F7FA" stroke="#E2E8F0"/>`,
        text(x+16,headerBottom+23,metric.label,14,"#536176"),text(x+16,headerBottom+49,metric.value,20,metric.color,700),text(x+16,headerBottom+69,metric.detail,13,"#536176"));
    });
    parts.push(`<rect x="44" y="${tableTop}" width="1352" height="42" rx="4" fill="#17263D"/>`);
    let x=MARGIN;
    reportColumns.forEach((column,i)=>{ parts.push(text(x+12,tableTop+27,column,14,"#FFFFFF",700)); x+=widths[i]; });
    let y=bodyTop;
    page.rows.forEach((row, rowIndex) => {
      parts.push(`<rect x="44" y="${y}" width="1352" height="${row.height}" fill="${rowIndex%2 ? "#F8FAFC" : "#FFFFFF"}"/>`);
      let columnX=MARGIN;
      row.cells.forEach((cell,i)=>{
        cell.forEach((line,j)=>parts.push(text(i===2?columnX+widths[i]-12:columnX+12,y+26+j*LINE,line,15,i===0?"#17263D":"#334155",i===0||i===2?600:400,i===2?"end":"start")));
        columnX+=widths[i];
      });
      y+=row.height;
      parts.push(`<path d="M44 ${y}H1396" stroke="#E2E8F0"/>`);
    });
    parts.push(`<path d="M44 1062H1396" stroke="#E2E8F0"/>`,text(44,1091,"AJM Monitoring | Nilai penuh PO sesuai status tahap",13,"#536176"),text(1396,1091,`Halaman ${index+1} / ${pages.length}`,13,"#536176",400,"end"),"</g></svg>");
    return parts.join("");
  });
}

// Image payloads are already compressed. ZIP STORE avoids recompression and extra dependencies.
function imageZip(files: { name: string; data: Buffer }[]) {
  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name);
    const checksum = crc32(file.data);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0); header.writeUInt16LE(20, 4); header.writeUInt16LE(0x800, 6); header.writeUInt16LE(33, 12);
    header.writeUInt32LE(checksum, 14); header.writeUInt32LE(file.data.length, 18); header.writeUInt32LE(file.data.length, 22); header.writeUInt16LE(name.length, 26);
    local.push(header, name, file.data);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6); entry.writeUInt16LE(0x800, 8); entry.writeUInt16LE(33, 14);
    entry.writeUInt32LE(checksum, 16); entry.writeUInt32LE(file.data.length, 20); entry.writeUInt32LE(file.data.length, 24); entry.writeUInt16LE(name.length, 28); entry.writeUInt32LE(offset, 42);
    central.push(entry, name);
    offset += header.length + name.length + file.data.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, directory, end]);
}

export async function createReportImages(projects: Project[], subtotal: string, summary: string, plants: Map<string, string>, format: "png" | "jpeg") {
  const { default: sharp } = await import("sharp");
  const pages = reportSvgPages(projects, subtotal, summary, plants);
  const images: { name: string; data: Buffer }[] = [];
  // Encode sequentially to keep peak memory bounded on small hosting instances.
  for (const [index, svg] of pages.entries()) {
    const image = sharp(Buffer.from(svg), { density: 96 }).resize({ width: 2160 });
    const data = await (format === "png" ? image.png({ compressionLevel: 9, adaptiveFiltering: true }) : image.jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: "4:4:4" })).toBuffer();
    images.push({ name: `ajm-po-${todayWib()}-${String(index+1).padStart(3,"0")}.${format}`, data });
  }
  return images.length === 1 ? { data: images[0].data, mime: "image/"+format, extension: format, pages: 1 }
    : { data: imageZip(images), mime: "application/zip", extension: "zip", pages: images.length };
}
