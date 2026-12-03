import * as XLSX from 'xlsx';
import type { SectionCode, StudentFormInput } from '../types/academic';
import { normalizeUsn } from './studentService';

export type SupportedFileExtension = 'xlsx' | 'xls' | 'csv';

export interface ParsedSpreadsheetRow {
  rowId: string;
  usn: string;
  name: string;
  email: string;
  phone: string;
  branch: string;
  scheme: string;
  admissionYear: string;
  currentSemester: string;
  section: string;
  raw: Record<string, string | number | boolean | null>;
}

export interface ParsedStudentSpreadsheet {
  fileName: string;
  extension: SupportedFileExtension;
  sheetName: string;
  headers: string[];
  rows: ParsedSpreadsheetRow[];
}

function detectExtension(fileName: string): SupportedFileExtension {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.xlsx')) return 'xlsx';
  if (lower.endsWith('.xls')) return 'xls';
  if (lower.endsWith('.csv')) return 'csv';
  throw new Error('Unsupported file format. Please upload an .xlsx, .xls, or .csv file.');
}

function findColumnKey(headers: string[], candidates: string[]): string | undefined {
  const normalizedMap = new Map<string, string>();
  for (const h of headers) {
    normalizedMap.set(h.toLowerCase().replace(/[^a-z0-9]/g, ''), h);
  }
  for (const cand of candidates) {
    const match = normalizedMap.get(cand.toLowerCase().replace(/[^a-z0-9]/g, ''));
    if (match) return match;
  }
  return undefined;
}

export async function parseStudentSpreadsheet(file: File): Promise<ParsedStudentSpreadsheet> {
  const extension = detectExtension(file.name);
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('The uploaded spreadsheet does not contain any sheets.');
  }

  const sheet = workbook.Sheets[sheetName];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  if (rawMatrix.length < 2) {
    throw new Error('The uploaded file must contain a header row and at least one student row.');
  }

  const rawHeaders = (rawMatrix[0] || []).map((cell) => String(cell ?? '').trim());
  const headers = rawHeaders.filter((h) => h.length > 0);
  if (headers.length === 0) {
    throw new Error('Could not detect valid column headers in the first row.');
  }

  const rawObjects = XLSX.utils.sheet_to_json<Record<string, string | number | boolean | null>>(
    sheet,
    { defval: '' }
  );

  const usnKey = findColumnKey(headers, ['USN', 'UniversitySeatNumber', 'RollNo', 'StudentID']);
  const nameKey = findColumnKey(headers, ['Student Name', 'StudentName', 'Name', 'FullName']);
  const emailKey = findColumnKey(headers, ['Email', 'EmailAddress', 'Mail']);
  const phoneKey = findColumnKey(headers, ['Phone Number', 'PhoneNumber', 'Phone', 'Mobile']);
  const branchKey = findColumnKey(headers, ['Branch', 'Department', 'Dept']);
  const schemeKey = findColumnKey(headers, ['VTU Scheme', 'Scheme']);
  const yearKey = findColumnKey(headers, ['Admission Year', 'AdmissionYear', 'Batch', 'Year']);
  const semKey = findColumnKey(headers, ['Current Semester', 'CurrentSemester', 'Semester', 'Sem']);
  const secKey = findColumnKey(headers, ['Section', 'Sec']);

  const rows: ParsedSpreadsheetRow[] = rawObjects
    .filter((obj) => Object.values(obj).some((val) => String(val ?? '').trim() !== ''))
    .map((obj, index) => {
      const rawUsn = usnKey ? String(obj[usnKey] ?? '') : '';
      const rawName = nameKey ? String(obj[nameKey] ?? '') : '';
      return {
        rowId: `row-${index}-${Date.now()}`,
        usn: normalizeUsn(rawUsn),
        name: rawName.trim(),
        email: emailKey ? String(obj[emailKey] ?? '').trim() : '',
        phone: phoneKey ? String(obj[phoneKey] ?? '').trim() : '',
        branch: branchKey ? String(obj[branchKey] ?? 'CSE').trim() : 'CSE',
        scheme: schemeKey ? String(obj[schemeKey] ?? 'VTU 2022').trim() : 'VTU 2022',
        admissionYear: yearKey ? String(obj[yearKey] ?? '2025').trim() : '2025',
        currentSemester: semKey ? String(obj[semKey] ?? '1').trim() : '1',
        section: secKey ? String(obj[secKey] ?? 'A').trim().toUpperCase() : 'A',
        raw: obj,
      };
    });

  if (rows.length === 0) {
    throw new Error('No non-empty student rows were found in the uploaded file.');
  }

  return {
    fileName: file.name,
    extension,
    sheetName,
    headers,
    rows,
  };
}

export function exportUpdatedStudentSpreadsheet(
  parsed: ParsedStudentSpreadsheet,
  remainingRows: ParsedSpreadsheetRow[],
  outputFormat?: SupportedFileExtension
): string {
  const format = outputFormat || parsed.extension;
  const cleanObjects = remainingRows.map((row) => {
    const obj: Record<string, string | number | boolean | null> = {};
    for (const h of parsed.headers) {
      obj[h] = row.raw[h] ?? '';
    }
    return obj;
  });

  const worksheet = XLSX.utils.json_to_sheet(cleanObjects, { header: parsed.headers });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, parsed.sheetName || 'Students');

  const baseName = parsed.fileName.replace(/\.(xlsx|xls|csv)$/i, '');
  const outputFileName = `${baseName}_updated.${format}`;

  XLSX.writeFile(workbook, outputFileName, {
    bookType: format === 'csv' ? 'csv' : format === 'xls' ? 'xls' : 'xlsx',
  });

  return outputFileName;
}

export function toStudentFormInputs(rows: ParsedSpreadsheetRow[]): StudentFormInput[] {
  return rows.map((row) => {
    const secUpper = row.section.trim().toUpperCase();
    const section: SectionCode = secUpper === 'B' || secUpper === 'C' ? secUpper : 'A';
    return {
      usn: normalizeUsn(row.usn),
      name: row.name.trim(),
      email: row.email.trim(),
      phone: row.phone.trim(),
      branch: 'CSE',
      scheme: 'VTU 2022',
      admissionYear: row.admissionYear || '2025',
      currentSemester: row.currentSemester || '1',
      section,
    };
  });
}
