import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { Loader2, AlertCircle, FileSpreadsheet } from 'lucide-react';

export function ExcelRenderer({ url, zoom = 100, searchPage, searchQuery = '' }) {
  const [workbook, setWorkbook] = useState(null);
  const [activeSheetName, setActiveSheetName] = useState('');
  const [sheetData, setSheetData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCancelled = false;
    setLoading(true);
    setError(null);

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch Excel spreadsheet`);
        return res.arrayBuffer();
      })
      .then((buffer) => {
        if (isCancelled) return;
        const wb = XLSX.read(buffer, { type: 'array' });
        setWorkbook(wb);
        const firstSheet = wb.SheetNames[0] || '';
        setActiveSheetName(firstSheet);
        if (firstSheet) {
          const ws = wb.Sheets[firstSheet];
          const json = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
          setSheetData(json);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (isCancelled) return;
        console.error('XLSX parsing error:', err);
        setError(err.message || 'Failed to parse Excel file');
        setLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [url]);

  const handleSelectSheet = (sheetName) => {
    if (!workbook) return;
    setActiveSheetName(sheetName);
    const ws = workbook.Sheets[sheetName];
    const json = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    setSheetData(json);
  };

  useEffect(() => {
    if (!workbook || !searchPage || !workbook.SheetNames[searchPage - 1]) return;
    const name = workbook.SheetNames[searchPage - 1];
    setActiveSheetName(name);
    setSheetData(XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: '' }));
  }, [workbook, searchPage]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 min-h-[360px]">
        <Loader2 className="animate-spin text-emerald-600 mb-3" size={32} />
        <span className="text-xs font-semibold text-slate-600">Loading spreadsheet data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center min-h-[300px]">
        <AlertCircle className="text-red-500 mb-2" size={36} />
        <p className="text-sm font-bold text-slate-800">Could not read Excel file</p>
        <p className="text-xs text-slate-500 mt-1 max-w-xs">{error}</p>
      </div>
    );
  }

  const maxCols = sheetData.reduce((max, row) => Math.max(max, row.length), 0);
  const getColLetter = (index) => {
    let letter = '';
    while (index >= 0) {
      letter = String.fromCharCode((index % 26) + 65) + letter;
      index = Math.floor(index / 26) - 1;
    }
    return letter;
  };

  return (
    <div className="w-full h-full min-h-0 flex flex-col bg-white overflow-hidden">
      {/* Sheets Tab Bar if multiple sheets exist */}
      {workbook && workbook.SheetNames.length > 0 && (
        <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 border-b border-slate-200 overflow-x-auto no-scrollbar">
          <FileSpreadsheet size={15} className="text-emerald-600 shrink-0 mr-1" />
          {workbook.SheetNames.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => handleSelectSheet(name)}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all shrink-0 ${
                activeSheetName === name
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200 bg-white border border-slate-200'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {/* Spreadsheet Grid View */}
      <div
        className="w-full flex-1 min-h-0 overflow-auto"
      >
        <table className="w-full border-collapse text-left text-xs font-sans" style={{ zoom: `${zoom}%` }}>
          <thead>
            <tr className="bg-slate-100 sticky top-0 z-10 border-b border-slate-300">
              <th className="w-8 px-2 py-1.5 text-center text-[10px] font-bold text-slate-400 border-r border-slate-300 bg-slate-200 sticky left-0 z-20">
                #
              </th>
              {Array.from({ length: maxCols }).map((_, cIdx) => (
                <th
                  key={cIdx}
                  className="px-3 py-1.5 text-center text-[11px] font-bold text-slate-700 border-r border-slate-300 min-w-[85px] bg-slate-100"
                >
                  {getColLetter(cIdx)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheetData.map((row, rIdx) => (
              <tr
                key={rIdx}
                className={rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70 hover:bg-emerald-50/50'}
              >
                <td className="px-2 py-1.5 text-center text-[10px] font-semibold text-slate-400 bg-slate-100 border-r border-b border-slate-200 sticky left-0 z-10 select-none">
                  {rIdx + 1}
                </td>
                {Array.from({ length: maxCols }).map((_, cIdx) => {
                  const val = row[cIdx] !== undefined && row[cIdx] !== null ? String(row[cIdx]) : '';
                  const isHeader = rIdx === 0;
                  return (
                    <td
                      key={cIdx}
                      className={`px-3 py-1.5 border-r border-b border-slate-200 text-slate-800 truncate max-w-[200px] ${
                        isHeader ? 'font-bold bg-slate-50/80 text-slate-900' : ''
                      }`}
                      title={val}
                    >
                      {searchQuery.trim() && val.toLocaleLowerCase().includes(searchQuery.trim().toLocaleLowerCase()) ? <mark>{val}</mark> : val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {sheetData.length === 0 && (
          <div className="p-8 text-center text-xs text-slate-400">Sheet is empty</div>
        )}
      </div>
    </div>
  );
}
