/**
 * Export laporan ke Excel (.xlsx) dan PDF.
 * Data diambil dari service yang sama dengan halaman Laporan, jadi angkanya selalu konsisten.
 */
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { labelOf, SAVING_CATEGORY } from "../../utils/constants";
import { round2 } from "../../utils/date";
import type { CategoryAmount } from "../dashboard/balance.service";
import { listTransactions } from "../transaction/transaction.service";
import { getMonthlyReport, getYearlyReport } from "./report.service";

export type ExportFormat = "xlsx" | "pdf";

const MONTHS_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

interface ExportTransaction {
  date: string;
  type: string;
  category: string;
  note: string;
  masuk: number;
  keluar: number;
}

interface ExportMonthRow {
  label: string;
  opening: number;
  income: number;
  expense: number;
  debtPaid: number;
  debtReceived: number;
  closing: number;
}

interface ExportData {
  title: string;
  periodLabel: string;
  fileBase: string;
  summary: { label: string; value: number }[];
  months: ExportMonthRow[] | null;
  expenseByCategory: CategoryAmount[];
  incomeBySource: CategoryAmount[];
  transactions: ExportTransaction[];
}

export interface ExportFile {
  buffer: Buffer;
  filename: string;
  contentType: string;
}

export type ExportTarget = { period: "month"; month: string } | { period: "year"; year: number };

// ---------------------------------------------------------------------------
// Pengumpulan data
// ---------------------------------------------------------------------------

function summaryLines(summary: {
  openingBalance: number;
  income: number;
  expense: number;
  saving: number;
  debtPaid: number;
  debtReceived: number;
  closingBalance: number;
}) {
  return [
    { label: "Saldo awal", value: summary.openingBalance },
    { label: "Pemasukan", value: summary.income },
    { label: "Pengeluaran (tanpa tabungan)", value: round2(summary.expense - summary.saving) },
    { label: "Tabungan", value: summary.saving },
    { label: "Bayar utang", value: summary.debtPaid },
    { label: "Terima piutang", value: summary.debtReceived },
    { label: "Saldo akhir", value: summary.closingBalance },
  ];
}

/** Ambil SEMUA transaksi pada rentang tanggal (inklusif), dibaca per halaman. */
async function collectTransactions(userId: number, from: string, to: string): Promise<ExportTransaction[]> {
  const result: ExportTransaction[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const data = await listTransactions(userId, { type: "all", from, to, page, limit: 100 });
    totalPages = data.totalPages;

    for (const tx of data.items) {
      let type = "Pemasukan";
      let note = tx.description ?? "";
      if (tx.type === "expense") {
        type = tx.category === SAVING_CATEGORY ? "Tabungan" : "Pengeluaran";
      } else if (tx.type === "debt_payment") {
        type = tx.category === "utang" ? "Bayar utang" : "Terima piutang";
        note = [tx.personName, tx.description].filter(Boolean).join(" - ");
      }
      result.push({
        date: String(tx.date).slice(0, 10),
        type,
        category: tx.type === "debt_payment" ? "-" : labelOf(tx.category),
        note,
        masuk: tx.direction === "in" ? tx.amount : 0,
        keluar: tx.direction === "out" ? tx.amount : 0,
      });
    }
    page += 1;
  } while (page <= totalPages && page <= 100);

  // Urut dari tanggal terlama agar enak dibaca sebagai buku kas
  return result.reverse();
}

async function buildExportData(userId: number, target: ExportTarget): Promise<ExportData> {
  if (target.period === "month") {
    const { month } = target;
    const [year, m] = month.split("-").map(Number);
    const report = await getMonthlyReport(userId, month);
    const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
    const label = `${MONTHS_LONG[m - 1]} ${year}`;

    return {
      title: "Laporan Keuangan Bulanan",
      periodLabel: label,
      fileBase: `Laporan Monee ${month}`,
      summary: summaryLines(report.summary),
      months: null,
      expenseByCategory: report.expenseByCategory,
      incomeBySource: report.incomeBySource,
      transactions: await collectTransactions(userId, `${month}-01`, `${month}-${String(lastDay).padStart(2, "0")}`),
    };
  }

  const { year } = target;
  const report = await getYearlyReport(userId, year);
  return {
    title: "Laporan Keuangan Tahunan",
    periodLabel: `Tahun ${year}`,
    fileBase: `Laporan Monee ${year}`,
    summary: summaryLines(report.summary),
    months: report.months.map((item) => ({
      label: MONTHS_LONG[item.month - 1],
      opening: item.openingBalance,
      income: item.income,
      expense: item.expense,
      debtPaid: item.debtPaid,
      debtReceived: item.debtReceived,
      closing: item.closingBalance,
    })),
    expenseByCategory: report.expenseByCategory,
    incomeBySource: report.incomeBySource,
    transactions: await collectTransactions(userId, `${year}-01-01`, `${year}-12-31`),
  };
}

// ---------------------------------------------------------------------------
// Excel
// ---------------------------------------------------------------------------

const RUPIAH_FORMAT = '"Rp" #,##0;[Red]-"Rp" #,##0';
const HEADER_FILL: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEDE9FE" } };

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true };
  row.alignment = { vertical: "middle" };
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.border = { bottom: { style: "thin", color: { argb: "FFCBD5E1" } } };
  });
}

async function toXlsx(data: ExportData): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Monee";
  workbook.created = new Date();

  // --- Sheet 1: Ringkasan
  const summarySheet = workbook.addWorksheet("Ringkasan");
  summarySheet.columns = [{ width: 34 }, { width: 22 }, { width: 16 }];
  summarySheet.addRow([data.title]).font = { bold: true, size: 16 };
  summarySheet.addRow([data.periodLabel]).font = { color: { argb: "FF64748B" } };
  summarySheet.addRow([]);

  styleHeader(summarySheet.addRow(["Ringkasan", "Nominal"]));
  data.summary.forEach((line, index) => {
    const row = summarySheet.addRow([line.label, line.value]);
    row.getCell(2).numFmt = RUPIAH_FORMAT;
    if (index === data.summary.length - 1) row.font = { bold: true };
  });

  const addCategoryTable = (heading: string, items: CategoryAmount[]) => {
    summarySheet.addRow([]);
    styleHeader(summarySheet.addRow([heading, "Nominal", "Persen"]));
    if (items.length === 0) summarySheet.addRow(["Belum ada data"]);
    for (const item of items) {
      const row = summarySheet.addRow([labelOf(item.category), item.amount, item.percent / 100]);
      row.getCell(2).numFmt = RUPIAH_FORMAT;
      row.getCell(3).numFmt = "0%";
    }
  };
  addCategoryTable("Pengeluaran per kategori (tanpa tabungan)", data.expenseByCategory);
  addCategoryTable("Pemasukan per sumber", data.incomeBySource);

  // --- Sheet 2 (tahunan): Per bulan
  if (data.months) {
    const sheet = workbook.addWorksheet("Per Bulan");
    sheet.columns = [
      { header: "Bulan", width: 16 },
      { header: "Saldo awal", width: 18 },
      { header: "Pemasukan", width: 18 },
      { header: "Pengeluaran", width: 18 },
      { header: "Bayar utang", width: 18 },
      { header: "Terima piutang", width: 18 },
      { header: "Saldo akhir", width: 18 },
    ];
    styleHeader(sheet.getRow(1));
    for (const item of data.months) {
      const row = sheet.addRow([
        item.label,
        item.opening,
        item.income,
        item.expense,
        item.debtPaid,
        item.debtReceived,
        item.closing,
      ]);
      for (let col = 2; col <= 7; col += 1) row.getCell(col).numFmt = RUPIAH_FORMAT;
    }
    sheet.addRow([]);
    sheet.addRow(["Catatan: kolom Pengeluaran sudah termasuk tabungan."]).font = {
      italic: true,
      color: { argb: "FF64748B" },
    };
  }

  // --- Sheet: Transaksi
  const txSheet = workbook.addWorksheet("Transaksi");
  txSheet.columns = [
    { header: "Tanggal", key: "date", width: 14 },
    { header: "Jenis", key: "type", width: 16 },
    { header: "Kategori", key: "category", width: 16 },
    { header: "Keterangan", key: "note", width: 40 },
    { header: "Masuk", key: "masuk", width: 18 },
    { header: "Keluar", key: "keluar", width: 18 },
  ];
  styleHeader(txSheet.getRow(1));
  txSheet.views = [{ state: "frozen", ySplit: 1 }];
  for (const tx of data.transactions) {
    const row = txSheet.addRow({
      date: tx.date,
      type: tx.type,
      category: tx.category,
      note: tx.note,
      masuk: tx.masuk || null,
      keluar: tx.keluar || null,
    });
    row.getCell("masuk").numFmt = RUPIAH_FORMAT;
    row.getCell("keluar").numFmt = RUPIAH_FORMAT;
  }
  if (data.transactions.length > 0) {
    const last = data.transactions.length + 1;
    const total = txSheet.addRow({
      note: "Total",
      masuk: { formula: `SUM(E2:E${last})` },
      keluar: { formula: `SUM(F2:F${last})` },
    });
    total.font = { bold: true };
    total.getCell("masuk").numFmt = RUPIAH_FORMAT;
    total.getCell("keluar").numFmt = RUPIAH_FORMAT;
  }

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------

/** 1234567 -> "Rp 1.234.567" (dibuat manual agar aman untuk font bawaan PDF). */
function rupiah(value: number): string {
  const negative = value < 0;
  const [whole, decimal] = Math.abs(round2(value)).toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const text = decimal === "00" ? grouped : `${grouped},${decimal}`;
  return `${negative ? "-" : ""}Rp ${text}`;
}

const MARGIN = 40;
const INK = "#1e1b2e";
const MUTED = "#6b7280";
const LINE = "#e5e7eb";
const ACCENT = "#ede9fe";

interface Column {
  header: string;
  width: number;
  align?: "left" | "right";
}

function toPdf(data: ExportData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: MARGIN, bufferPages: true, info: { Title: data.title, Author: "Monee" } });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageWidth = doc.page.width - MARGIN * 2;
    const bottomLimit = () => doc.page.height - MARGIN - 20;

    const ensureSpace = (height: number) => {
      if (doc.y + height > bottomLimit()) doc.addPage();
    };

    const heading = (text: string) => {
      ensureSpace(50);
      doc.moveDown(0.8).font("Helvetica-Bold").fontSize(12).fillColor(INK).text(text, MARGIN, doc.y);
      doc.moveDown(0.3);
    };

    const tableRow = (columns: Column[], cells: string[], options: { header?: boolean; bold?: boolean } = {}) => {
      const rowHeight = 18;
      ensureSpace(rowHeight);
      const y = doc.y;
      if (options.header) doc.rect(MARGIN, y - 2, pageWidth, rowHeight).fill(ACCENT);
      doc
        .font(options.header || options.bold ? "Helvetica-Bold" : "Helvetica")
        .fontSize(9)
        .fillColor(INK);
      let x = MARGIN;
      columns.forEach((column, index) => {
        doc.text(cells[index] ?? "", x + 4, y + 2, {
          width: column.width - 8,
          align: column.align ?? "left",
          height: 11,
          ellipsis: true,
        });
        x += column.width;
      });
      doc
        .moveTo(MARGIN, y + rowHeight - 2)
        .lineTo(MARGIN + pageWidth, y + rowHeight - 2)
        .strokeColor(LINE)
        .lineWidth(0.5)
        .stroke();
      doc.y = y + rowHeight;
      doc.x = MARGIN;
    };

    // Judul
    doc.font("Helvetica-Bold").fontSize(20).fillColor(INK).text("Monee", MARGIN, MARGIN);
    doc.font("Helvetica-Bold").fontSize(14).text(data.title);
    doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(data.periodLabel);
    doc.moveDown(0.5);

    // Ringkasan
    heading("Ringkasan");
    const summaryCols: Column[] = [
      { header: "Keterangan", width: pageWidth * 0.6 },
      { header: "Nominal", width: pageWidth * 0.4, align: "right" },
    ];
    tableRow(summaryCols, summaryCols.map((c) => c.header), { header: true });
    data.summary.forEach((line, index) =>
      tableRow(summaryCols, [line.label, rupiah(line.value)], { bold: index === data.summary.length - 1 }),
    );

    // Kategori
    const categoryTable = (title: string, items: CategoryAmount[]) => {
      heading(title);
      const cols: Column[] = [
        { header: "Kategori", width: pageWidth * 0.5 },
        { header: "Nominal", width: pageWidth * 0.3, align: "right" },
        { header: "Persen", width: pageWidth * 0.2, align: "right" },
      ];
      tableRow(cols, cols.map((c) => c.header), { header: true });
      if (items.length === 0) tableRow(cols, ["Belum ada data", "", ""]);
      for (const item of items) tableRow(cols, [labelOf(item.category), rupiah(item.amount), `${item.percent}%`]);
    };
    categoryTable("Pengeluaran per kategori (tanpa tabungan)", data.expenseByCategory);
    categoryTable("Pemasukan per sumber", data.incomeBySource);

    // Per bulan (tahunan)
    if (data.months) {
      heading("Rincian per bulan");
      const cols: Column[] = [
        { header: "Bulan", width: pageWidth * 0.18 },
        { header: "Saldo awal", width: pageWidth * 0.21, align: "right" },
        { header: "Masuk", width: pageWidth * 0.2, align: "right" },
        { header: "Keluar", width: pageWidth * 0.2, align: "right" },
        { header: "Saldo akhir", width: pageWidth * 0.21, align: "right" },
      ];
      tableRow(cols, cols.map((c) => c.header), { header: true });
      for (const item of data.months) {
        tableRow(cols, [
          item.label,
          rupiah(item.opening),
          rupiah(item.income + item.debtReceived),
          rupiah(item.expense + item.debtPaid),
          rupiah(item.closing),
        ]);
      }
    }

    // Transaksi
    heading("Daftar transaksi");
    const txCols: Column[] = [
      { header: "Tanggal", width: pageWidth * 0.12 },
      { header: "Jenis", width: pageWidth * 0.13 },
      { header: "Kategori", width: pageWidth * 0.12 },
      { header: "Keterangan", width: pageWidth * 0.29 },
      { header: "Masuk", width: pageWidth * 0.17, align: "right" },
      { header: "Keluar", width: pageWidth * 0.17, align: "right" },
    ];
    tableRow(txCols, txCols.map((c) => c.header), { header: true });
    if (data.transactions.length === 0) tableRow(txCols, ["Belum ada transaksi", "", "", "", "", ""]);
    for (const tx of data.transactions) {
      tableRow(txCols, [
        tx.date,
        tx.type,
        tx.category,
        tx.note,
        tx.masuk ? rupiah(tx.masuk) : "",
        tx.keluar ? rupiah(tx.keluar) : "",
      ]);
    }

    // Nomor halaman
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i += 1) {
      doc.switchToPage(range.start + i);
      // margin bawah dinolkan agar teks footer tidak memicu halaman baru
      doc.page.margins.bottom = 0;
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(MUTED)
        .text(`Dibuat oleh Monee - Halaman ${i + 1} dari ${range.count}`, MARGIN, doc.page.height - MARGIN + 6, {
          width: pageWidth,
          align: "center",
          lineBreak: false,
        });
    }

    doc.end();
  });
}

// ---------------------------------------------------------------------------

export async function exportReport(
  userId: number,
  target: ExportTarget,
  format: ExportFormat,
): Promise<ExportFile> {
  const data = await buildExportData(userId, target);

  if (format === "xlsx") {
    return {
      buffer: await toXlsx(data),
      filename: `${data.fileBase}.xlsx`,
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    };
  }
  return {
    buffer: await toPdf(data),
    filename: `${data.fileBase}.pdf`,
    contentType: "application/pdf",
  };
}