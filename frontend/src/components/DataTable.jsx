import React, { useState } from 'react';
import { Search, Download, ChevronLeft, ChevronRight, Eye, AlertTriangle } from 'lucide-react';
import Badge from './Badge';
import { formatCurrency } from '../lib/utils';

import RecordDetailsModal from './RecordDetailsModal';

const DataTable = ({ 
  data = [], 
  onDownload, 
  totalItems = 0, 
  currentPage = 1, 
  onPageChange,
  isLoading = false,
  currency = "USD"
}) => {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('All');
  const [sortConfig, setSortConfig] = useState({ key: 'risk_score', direction: 'desc' });
  const [selectedRecord, setSelectedRecord] = useState(null);
  const itemsPerPage = 25;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const requestSort = (key) => {
    let direction = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const filteredData = React.useMemo(() => {
    let result = data.filter(row => {
      const nameMatch = (row.name || row.Name || '').toLowerCase().includes(search.toLowerCase());
      const idMatch = (row.id || row.id_detected || '').toLowerCase().includes(search.toLowerCase());
      const riskMatch = riskFilter === 'All' || row.risk_label === riskFilter;
      return (nameMatch || idMatch) && riskMatch;
    });

    if (sortConfig.key) {
      result.sort((a, b) => {
        const aVal = a[sortConfig.key] || a[sortConfig.key.toLowerCase()] || 0;
        const bVal = b[sortConfig.key] || b[sortConfig.key.toLowerCase()] || 0;
        
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return result;
  }, [data, search, riskFilter, sortConfig]);

    return (
      <div className="bg-white dark:bg-slate-800 border-0.5 border-borderBeige dark:border-slate-700 rounded-card overflow-hidden">
        {/* ... (keep existing modal) */}
        <RecordDetailsModal 
          isOpen={!!selectedRecord} 
          onClose={() => setSelectedRecord(null)} 
          record={selectedRecord}
          currency={currency}
        />
        {/* Table Header / Actions */}
        <div className="p-4 border-b-0.5 border-borderBeige dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-4 min-w-[300px]">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text"
                placeholder="Search by name or ID..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border-0.5 border-borderBeige dark:border-slate-700 rounded-component text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select 
              className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border-0.5 border-borderBeige dark:border-slate-700 rounded-component text-sm focus:outline-none cursor-pointer"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
            >
              <option value="All">All Risk Levels</option>
              <option value="Low">Low Risk</option>
              <option value="Medium">Medium Risk</option>
              <option value="High">High Risk</option>
            </select>
          </div>
          
          <button 
            onClick={onDownload}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-component hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Download className="w-4 h-4" /> Download Excel
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto relative min-h-[400px]">
          {isLoading && (
            <div className="absolute inset-0 bg-white/50 dark:bg-slate-800/50 flex items-center justify-center z-10 backdrop-blur-[1px]">
               <div className="flex items-center gap-2 text-primary font-medium">
                 <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                 Loading records...
               </div>
            </div>
          )}
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 text-xs uppercase tracking-wider text-slate-500 font-medium whitespace-nowrap">
                <th 
                  className="px-6 py-4 cursor-pointer hover:text-primary transition-colors"
                  onClick={() => requestSort('name')}
                >
                  ID / Name {sortConfig.key === 'name' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th 
                  className="px-6 py-4 cursor-pointer hover:text-primary transition-colors"
                  onClick={() => requestSort('txn_amount')}
                >
                  Amount {sortConfig.key === 'txn_amount' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-6 py-4">FATF</th>
                <th className="px-6 py-4 text-center">OFAC (C)</th>
                <th className="px-6 py-4">OFAC (Name)</th>
                <th 
                  className="px-6 py-4 text-center cursor-pointer hover:text-primary transition-colors"
                  onClick={() => requestSort('risk_score')}
                >
                  Score {sortConfig.key === 'risk_score' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-6 py-4 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y-0.5 divide-borderBeige dark:divide-slate-700">
              {filteredData.map((row, idx) => (
                <tr key={row.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors group">
                <td className="px-6 py-4 min-w-[200px]">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{row.name || row.Name || 'Unknown'}</div>
                  <div className="text-[10px] font-mono text-slate-400 capitalize">{row.id || row.id_detected || 'no-id'}</div>
                </td>

                <td className="px-6 py-4 text-sm font-mono text-slate-600 dark:text-slate-400">
                  {formatCurrency(row.txn_amount || row.amount || 0, currency)}
                </td>
                
                <td className="px-6 py-4 text-sm">
                  {row.fatf_level === 'black' ? (
                    <Badge variant="high">Black</Badge>
                  ) : row.fatf_level === 'grey' ? (
                    <Badge variant="medium">Grey</Badge>
                  ) : (
                    <span className="text-slate-300 text-xs">None</span>
                  )}
                </td>

                <td className="px-6 py-4 text-center text-sm">
                  {row.ofac_country_flag ? (
                    <AlertTriangle className="w-4 h-4 text-highRisk mx-auto" />
                  ) : (
                    <span className="text-slate-300">——</span>
                  )}
                </td>

                <td className="px-6 py-4">
                   {row.ofac_confidence >= 85 ? (
                     <Badge variant="high" className="cursor-help" title={`Matched: ${row.ofac_name_matched} (${Math.round(row.ofac_confidence)}%)`}>Confirmed</Badge>
                   ) : row.ofac_confidence >= 70 ? (
                     <Badge variant="medium" className="cursor-help" title={`Matched: ${row.ofac_name_matched} (${Math.round(row.ofac_confidence)}%)`}>Possible</Badge>
                   ) : (
                     <span className="text-slate-300 text-xs">None</span>
                   )}
                </td>

                <td className="px-6 py-4 text-center">
                  <div className={`text-sm font-bold ${
                    row.risk_score > 60 ? 'text-highRisk' : 
                    row.risk_score > 30 ? 'text-mediumRisk' : 
                    'text-success'
                  }`}>
                    {Math.round(row.risk_score || 0)}
                  </div>
                </td>

                <td className="px-6 py-4 text-right">
                  <button 
                    onClick={() => setSelectedRecord(row)}
                    className="p-2 text-slate-400 hover:text-primary transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {!isLoading && data.length === 0 && (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center text-slate-400 italic">
                  No records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      <div className="p-4 border-t-0.5 border-borderBeige dark:border-slate-700 flex items-center justify-between">
        <div className="text-sm text-slate-500">
          Showing <span className="font-medium text-slate-700 dark:text-slate-300">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="font-medium text-slate-700 dark:text-slate-300">{Math.min(currentPage * itemsPerPage, totalItems)}</span> of <span className="font-medium text-slate-700 dark:text-slate-300">{totalItems}</span> records
        </div>
        <div className="flex items-center gap-2">
          <button 
            disabled={currentPage === 1 || isLoading}
            onClick={() => onPageChange(currentPage - 1)}
            className="p-2 border-0.5 border-borderBeige dark:border-slate-700 rounded-component disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <span className="text-xs font-medium text-slate-500">Page {currentPage} of {totalPages || 1}</span>

          <button 
            disabled={currentPage === totalPages || isLoading || totalPages === 0}
            onClick={() => onPageChange(currentPage + 1)}
            className="p-2 border-0.5 border-borderBeige dark:border-slate-700 rounded-component disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DataTable;
