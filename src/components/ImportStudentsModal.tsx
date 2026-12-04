import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import {
  parseStudentSpreadsheet,
  toStudentFormInputs,
  type ParsedStudentSpreadsheet,
} from '../services/fileStudentService';
import {
  importUniqueStudentsBatch,
  normalizeUsn,
  validateStudentInput,
} from '../services/studentService';
import type { UserProfile } from '../types/academic';

interface ImportStudentsModalProps {
  open: boolean;
  existingAllUsns: string[];
  adminProfile: UserProfile;
  onClose: () => void;
  onImported: (summary: string) => void;
}

export function ImportStudentsModal({
  open,
  existingAllUsns,
  adminProfile,
  onClose,
  onImported,
}: ImportStudentsModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [parsed, setParsed] = useState<ParsedStudentSpreadsheet | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const previewStats = useMemo(() => {
    if (!parsed) return null;
    const formInputs = toStudentFormInputs(parsed.rows);
    const seen = new Set(existingAllUsns.map((u) => normalizeUsn(u)));
    let readyCount = 0;
    let duplicateCount = 0;
    let invalidCount = 0;
    const duplicateUsns: string[] = [];

    for (const item of formInputs) {
      const errors = validateStudentInput(item);
      if (Object.keys(errors).length > 0) {
        invalidCount += 1;
        continue;
      }
      if (seen.has(item.usn)) {
        duplicateCount += 1;
        duplicateUsns.push(item.usn);
        continue;
      }
      seen.add(item.usn);
      readyCount += 1;
    }

    return {
      totalRows: formInputs.length,
      readyCount,
      duplicateCount,
      invalidCount,
      duplicateUsns,
      formInputs,
    };
  }, [parsed, existingAllUsns]);

  if (!open) return null;

  const handleClose = () => {
    setParsed(null);
    setParseError(null);
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);

    try {
      const result = await parseStudentSpreadsheet(file);
      setParsed(result);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse uploaded file.');
      setParsed(null);
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!previewStats || previewStats.readyCount === 0) return;
    setImporting(true);
    setParseError(null);
    try {
      const result = await importUniqueStudentsBatch(
        previewStats.formInputs,
        existingAllUsns,
        adminProfile
      );
      const summary = `Imported ${result.importedCount} new student${
        result.importedCount === 1 ? '' : 's'
      } to Firestore${
        result.skippedDuplicateUsns.length > 0
          ? ` (${result.skippedDuplicateUsns.length} duplicate USN${
              result.skippedDuplicateUsns.length === 1 ? '' : 's'
            } skipped)`
          : ''
      }.`;
      onImported(summary);
      handleClose();
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Failed to import students.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-[#040711]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-students-title"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1424] flex items-center justify-between">
          <div>
            <h2 id="import-students-title" className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Import Students (Duplicate-Protected)
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Upload an .xlsx, .xls, or .csv file. Existing or duplicate USNs are automatically detected and skipped.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close import modal"
            className="p-2 rounded-xl text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-200/60 dark:hover:bg-[#162238] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
              id="import-students-file"
            />
            <label
              htmlFor="import-students-file"
              className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0D1424]/70 rounded-xl p-6 text-center hover:border-[#6366F1] hover:bg-slate-100 dark:hover:bg-[#162238]/60 cursor-pointer transition-colors"
            >
              <Upload className="w-6 h-6 text-[#4F46E5] dark:text-[#818CF8] mb-2" />
              <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {parsed ? parsed.fileName : 'Select Excel or CSV student file'}
              </span>
              <span className="text-[11px] text-[#64748B] mt-1">
                Supports .xlsx, .xls, and .csv matching the SmartEdu template
              </span>
            </label>
          </div>

          {parseError && (
            <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#DC2626] dark:text-[#EF4444] shrink-0 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}

          {previewStats && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="bg-[#F8FAFC] dark:bg-[#162238] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                  <span className="text-[#475569] dark:text-[#94A3B8] block">New Valid</span>
                  <span className="text-lg font-bold font-mono text-[#15803D] dark:text-[#22C55E] tabular-nums">
                    {previewStats.readyCount}
                  </span>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#162238] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                  <span className="text-[#475569] dark:text-[#94A3B8] block">Duplicates Skipped</span>
                  <span className="text-lg font-bold font-mono text-[#B45309] dark:text-[#F59E0B] tabular-nums">
                    {previewStats.duplicateCount}
                  </span>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#162238] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                  <span className="text-[#475569] dark:text-[#94A3B8] block">Invalid Rows</span>
                  <span className="text-lg font-bold font-mono text-[#DC2626] dark:text-[#EF4444] tabular-nums">
                    {previewStats.invalidCount}
                  </span>
                </div>
              </div>

              {previewStats.duplicateCount > 0 && (
                <div className="text-xs bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded-xl p-3 text-amber-800 dark:text-amber-200">
                  <span className="font-semibold text-[#B45309] dark:text-[#F59E0B]">Duplicate Prevention Active:</span> Skipped existing/duplicate USN(s):{' '}
                  <span className="font-mono">{previewStats.duplicateUsns.slice(0, 6).join(', ')}</span>
                  {previewStats.duplicateUsns.length > 6 ? '...' : ''}
                </div>
              )}

              {previewStats.readyCount > 0 && (
                <div className="text-xs bg-[#22C55E]/10 border border-[#22C55E]/30 rounded-xl p-3 text-emerald-700 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#22C55E] shrink-0" />
                  <span>
                    {previewStats.readyCount} unique student record
                    {previewStats.readyCount === 1 ? '' : 's'} ready to import into Cloud Firestore.
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              disabled={importing}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={importing || !previewStats || previewStats.readyCount === 0}
              onClick={() => void handleConfirmImport()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] disabled:opacity-50 cursor-pointer"
            >
              {importing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Importing...
                </>
              ) : (
                `Import ${previewStats?.readyCount || 0} Student${
                  previewStats?.readyCount === 1 ? '' : 's'
                }`
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
