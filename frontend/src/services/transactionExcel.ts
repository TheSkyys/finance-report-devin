import ExcelJS from 'exceljs';
import type { TransactionRecord } from './transactions';

const getDateInJakarta = (datetime: string) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date(datetime));

const getTodayInJakarta = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());

export async function downloadTransactionsExcel(transactions: TransactionRecord[]): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Finance Report Devin';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Transaksi', {
    properties: { tabColor: { argb: 'FF0F766E' } },
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  worksheet.columns = [
    { width: 38 },
    { width: 20 },
    { width: 28 },
    { width: 20 },
    { width: 22 },
  ];

  worksheet.mergeCells('A1:E1');
  const title = worksheet.getCell('A1');
  title.value = 'DAFTAR TRANSAKSI';
  title.font = { name: 'Aptos Display', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF17365D' } };
  title.alignment = { vertical: 'middle' };
  worksheet.getRow(1).height = 32;

  worksheet.mergeCells('A2:E2');
  const subtitle = worksheet.getCell('A2');
  subtitle.value = `Diekspor ${getTodayInJakarta()} · ${transactions.length} transaksi`;
  subtitle.font = { name: 'Aptos', size: 10, color: { argb: 'FF475569' } };
  subtitle.alignment = { vertical: 'middle' };
  worksheet.getRow(2).height = 22;

  worksheet.addTable({
    name: 'DaftarTransaksi',
    ref: 'A4',
    headerRow: true,
    style: { theme: 'TableStyleMedium2', showRowStripes: true },
    columns: [
      { name: 'Deskripsi', filterButton: true },
      { name: 'Tanggal', filterButton: true },
      { name: 'Kategori', filterButton: true },
      { name: 'Jenis', filterButton: true },
      { name: 'Jumlah (Rp)', filterButton: true },
    ],
    rows: transactions.map((transaction) => {
      const [year, month, day] = getDateInJakarta(transaction.datetime).split('-').map(Number);
      return [
        transaction.description || 'Tanpa deskripsi',
        new Date(Date.UTC(year, month - 1, day)),
        transaction.category,
        transaction.direction,
        transaction.amount,
      ];
    }),
  });

  const header = worksheet.getRow(4);
  header.height = 26;
  header.eachCell((cell) => {
    cell.font = { name: 'Aptos', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    cell.alignment = { vertical: 'middle', wrapText: true };
  });

  for (let rowNumber = 5; rowNumber <= transactions.length + 4; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    row.height = 22;
    row.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
      cell.font = { name: 'Aptos', size: 10, color: { argb: 'FF1E293B' } };
      cell.alignment = { vertical: 'middle', horizontal: columnNumber === 5 ? 'right' : 'left' };
      cell.border = { bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
    });
    worksheet.getCell(`B${rowNumber}`).numFmt = 'dd mmm yyyy';
    worksheet.getCell(`E${rowNumber}`).numFmt = '"Rp" #,##0.00';
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([new Uint8Array(buffer)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `transaksi-${getTodayInJakarta()}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
