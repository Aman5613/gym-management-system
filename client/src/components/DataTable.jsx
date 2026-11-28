import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, FileSpreadsheet, Search } from 'lucide-react';
import * as XLSX from 'xlsx';
import theme from '../theme/theme';

const getNestedValue = (obj, path) => {
  if (!path) return '';
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : ''), obj);
};

export default function DataTable({
  data = [],
  columns = [],
  pageSize = 10,
  searchPlaceholder = 'Search...',
  exportFileName = 'export',
  emptyMessage = 'No records found.',
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
      const dateA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });
  }, [data]);

  const filteredData = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return sortedData;

    return sortedData.filter((row) =>
      columns.some((col) => {
        if (col.searchable === false) return false;
        const raw = col.accessor ? getNestedValue(row, col.accessor) : '';
        return String(raw ?? '').toLowerCase().includes(query);
      })
    );
  }, [sortedData, columns, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedData = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, safePage, pageSize]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const buildExportRows = () => {
    const exportableColumns = columns.filter((col) => col.exportable !== false && (col.accessor || col.exportValue));
    return filteredData.map((row) => {
      const record = {};
      exportableColumns.forEach((col) => {
        const value = col.exportValue
          ? col.exportValue(row)
          : getNestedValue(row, col.accessor);
        record[col.header] = value ?? '';
      });
      return record;
    });
  };

  const handleExport = (format) => {
    const rows = buildExportRows();
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');

    if (format === 'csv') {
      XLSX.writeFile(workbook, `${exportFileName}.csv`, { bookType: 'csv' });
    } else {
      XLSX.writeFile(workbook, `${exportFileName}.xlsx`, { bookType: 'xlsx' });
    }
  };

  return (
    <div className={theme.components.card}>
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder={searchPlaceholder}
            className={`${theme.components.input} pl-9`}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            disabled={filteredData.length === 0}
            className={theme.components.buttonSecondary}
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            disabled={filteredData.length === 0}
            className={theme.components.buttonSecondary}
          >
            <Download className="h-4 w-4 text-slate-600" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              {columns.map((col, idx) => (
                <th key={col.accessor || col.header || idx} className="px-4 py-3">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length || 1} className="px-4 py-8 text-center text-slate-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIdx) => (
                <tr key={row._id || row.id || rowIdx} className="hover:bg-slate-50/75">
                  {columns.map((col, colIdx) => (
                    <td key={col.accessor || col.header || colIdx} className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {col.render ? col.render(row) : getNestedValue(row, col.accessor)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm text-slate-600 sm:flex-row">
        <span>
          Showing {filteredData.length === 0 ? 0 : (safePage - 1) * pageSize + 1} to{' '}
          {Math.min(safePage * pageSize, filteredData.length)} of {filteredData.length} entries
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={safePage <= 1}
            className={theme.components.buttonSecondary}
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          <span className="px-2 font-medium text-slate-700">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
            className={theme.components.buttonSecondary}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
