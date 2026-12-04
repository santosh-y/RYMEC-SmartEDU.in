import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  exportUpdatedStudentSpreadsheet,
  parseStudentSpreadsheet,
  type ParsedSpreadsheetRow,
  type ParsedStudentSpreadsheet,
  type SupportedFileExtension,
} from '../services/fileStudentService';

export function FileStudentRemoverPanel() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [parsedFile, setParsedFile] = useState<ParsedStudentSpreadsheet | null>(null);
  const [workingRows, setWorkingRows] = useState<ParsedSpreadsheetRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadFormat, setDownloadFormat] = useState<SupportedFileExtension>('xlsx');

  const [pendingRemovalIds, setPendingRemovalIds] = useState<string[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);
    setStatusMessage(null);

    try {
      const parsed = await parseStudentSpreadsheet(file);
      setParsedFile(parsed);
      setWorkingRows(parsed.rows);
      setSelectedIds(new Set());
      setSearchQuery('');
      setDownloadFormat(parsed.extension);
      setPendingRemovalIds(null);
      setStatusMessage(
        `Loaded ${parsed.rows.length} student rows from "${parsed.fileName}". Original file remains untouched.`
      );
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'Unable to read the uploaded spreadsheet.'
      );
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return workingRows;
    return workingRows.filter((row) =>
      `${row.usn} ${row.name} ${row.email}`.toLowerCase().includes(q)
    );
  }, [workingRows, searchQuery]);

  const allFilteredSelected =
    filteredRows.length > 0 && filteredRows.every((r) => selectedIds.has(r.rowId));

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const row of filteredRows) next.delete(row.rowId);
      } else {
        for (const row of filteredRows) next.add(row.rowId);
      }
      return next;
    });
  };

  const toggleRowSelection = (rowId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  };

  const confirmRemoveRows = () => {
    if (!pendingRemovalIds || pendingRemovalIds.length === 0) return;
    const removeSet = new Set(pendingRemovalIds);
    setWorkingRows((prev) => prev.filter((row) => !removeSet.has(row.rowId)));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of pendingRemovalIds) next.delete(id);
      return next;
    });
    setStatusMessage(
      `Removed ${pendingRemovalIds.length} student row${pendingRemovalIds.length === 1 ? '' : 's'} from the working copy.`
    );
    setPendingRemovalIds(null);
  };

  const handleRestoreOriginalRows = () => {
    if (!parsedFile) return;
    setWorkingRows(parsedFile.rows);
    setSelectedIds(new Set());
    setPendingRemovalIds(null);
    setStatusMessage(`Restored all ${parsedFile.rows.length} original rows in working preview.`);
  };

  const handleDownloadUpdated = () => {
    if (!parsedFile) return;
    const outputName = exportUpdatedStudentSpreadsheet(parsedFile, workingRows, downloadFormat);
    setStatusMessage(
      `Generated and downloaded "${outputName}" (${workingRows.length} records). Original file was not modified.`
    );
  };

  const originalCount = parsedFile?.rows.length || 0;
  const remainingCount = workingRows.length;
  const removedCount = originalCount - remainingCount;

  return (
    <div className="space-y-5">
      {/* Upload Card */}
      <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-xs dark:shadow-none">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#6366F1]/15 border border-[#6366F1]/30 text-[#4F46E5] dark:text-[#818CF8] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Remove Students from Uploaded Excel / CSV File
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1 max-w-2xl">
                Upload an existing .xlsx, .xls, or .csv student roster, search and remove single or multiple student rows, and download a brand-new updated file. Your original file is never modified.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => void handleFileUpload(e)}
              className="hidden"
              id="excel-csv-remover-upload"
            />
            <label
              htmlFor="excel-csv-remover-upload"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] cursor-pointer transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              {parsedFile ? 'Upload Another File' : 'Upload Excel / CSV File'}
            </label>
          </div>
        </div>

        {parseError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-200 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-[#DC2626] dark:text-[#EF4444] shrink-0 mt-0.5" />
            <span>{parseError}</span>
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200 flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#22C55E] shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>

      {/* Confirmation Dialog Banner when removing rows */}
      {pendingRemovalIds && (
        <div
          role="alertdialog"
          aria-labelledby="confirm-file-remove-heading"
          className="bg-[#F59E0B]/10 border border-[#F59E0B]/40 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h4 id="confirm-file-remove-heading" className="text-xs font-bold text-[#B45309] dark:text-[#F59E0B]">
              Confirm Row Removal from Uploaded File Copy
            </h4>
            <p className="text-xs text-amber-800 dark:text-amber-100 mt-0.5">
              Remove {pendingRemovalIds.length} selected student row
              {pendingRemovalIds.length === 1 ? '' : 's'} from the working dataset? The original uploaded file remains unchanged.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPendingRemovalIds(null)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmRemoveRows}
              className="px-3.5 py-1.5 rounded-xl bg-[#EF4444] text-white text-xs font-semibold hover:bg-red-600 cursor-pointer"
            >
              Confirm Remove ({pendingRemovalIds.length})
            </button>
          </div>
        </div>
      )}

      {parsedFile && (
        <>
          {/* Before vs After Metrics Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-xs dark:shadow-none">
              <span className="text-xs text-[#475569] dark:text-[#94A3B8]">Records Before Removal</span>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                {originalCount}
              </div>
              <span className="text-[11px] font-mono text-[#64748B] truncate block mt-1">
                {parsedFile.fileName}
              </span>
            </div>

            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-xs dark:shadow-none">
              <span className="text-xs text-[#475569] dark:text-[#94A3B8]">Removed Rows</span>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#DC2626] dark:text-[#EF4444]">
                {removedCount}
              </div>
              <span className="text-[11px] text-[#64748B] block mt-1">
                Excluded from updated output
              </span>
            </div>

            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-xs dark:shadow-none">
              <span className="text-xs text-[#475569] dark:text-[#94A3B8]">Records After Removal</span>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#15803D] dark:text-[#22C55E]">
                {remainingCount}
              </div>
              <span className="text-[11px] text-[#64748B] block mt-1">
                Ready for updated download
              </span>
            </div>
          </div>

          {/* Search, Multi-Select Bulk Remove & Download Updated File Toolbar */}
          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs dark:shadow-none">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search uploaded rows by USN or Name..."
                  aria-label="Search uploaded student file"
                  className="w-full h-9 pl-8 pr-3 text-xs border border-slate-300 dark:border-slate-700/80 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:border-[#6366F1]"
                />
              </div>

              {selectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setPendingRemovalIds(Array.from(selectedIds))}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-[#EF4444] text-white text-xs font-semibold hover:bg-red-600 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Selected ({selectedIds.size})
                </button>
              )}

              {removedCount > 0 && (
                <button
                  type="button"
                  onClick={handleRestoreOriginalRows}
                  className="h-9 px-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#162238] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#1E2D4A] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#0891B2] dark:text-[#22D3EE]" />
                  Reset Rows
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={downloadFormat}
                onChange={(e) => setDownloadFormat(e.target.value as SupportedFileExtension)}
                aria-label="Updated file format"
                className="h-9 px-2.5 text-xs font-mono border border-slate-300 dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1424] text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="xlsx">.xlsx</option>
                <option value="xls">.xls</option>
                <option value="csv">.csv</option>
              </select>

              <button
                type="button"
                disabled={workingRows.length === 0}
                onClick={handleDownloadUpdated}
                className="h-9 px-4 inline-flex items-center gap-2 rounded-xl bg-[#6366F1] text-white text-xs font-semibold hover:bg-[#5558E6] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download Updated File
              </button>
            </div>
          </div>

          {/* File Records Table */}
          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-xs dark:shadow-none">
            {filteredRows.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                No student rows match your search or all rows have been removed.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[460px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#F8FAFC] dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 text-[#475569] dark:text-[#94A3B8]">
                      <th className="py-3 px-4 w-10">
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAllFiltered}
                          aria-label="Select all visible rows"
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1424] text-[#6366F1]"
                        />
                      </th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">USN</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Student Name</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Email</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Phone</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Sem</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Section</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {filteredRows.map((row) => {
                      const checked = selectedIds.has(row.rowId);
                      return (
                        <tr
                          key={row.rowId}
                          className={checked ? 'bg-[#6366F1]/10' : 'hover:bg-slate-50 dark:hover:bg-[#162238]/70'}
                        >
                          <td className="py-2.5 px-4">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRowSelection(row.rowId)}
                              aria-label={`Select ${row.usn || row.name}`}
                              className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1424] text-[#6366F1]"
                            />
                          </td>
                          <td className="py-2.5 px-4 font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8] whitespace-nowrap">
                            {row.usn || '—'}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                            {row.name || '—'}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                            {row.email || '—'}
                          </td>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                            {row.phone || '—'}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                            {row.currentSemester}
                          </td>
                          <td className="py-2.5 px-4 text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                            Section {row.section}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setPendingRemovalIds([row.rowId])}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 text-[#DC2626] dark:text-[#EF4444] hover:bg-[#EF4444]/20 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
