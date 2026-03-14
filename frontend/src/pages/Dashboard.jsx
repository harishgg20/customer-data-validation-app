import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Share2, FileText, Calendar, Users, Shield, AlertTriangle, Info, Download } from 'lucide-react';
import KPICard from '../components/KPICard';
import ComplianceCard from '../components/ComplianceCard';
import RiskDonut from '../components/RiskDonut';
import DataTable from '../components/DataTable';
import Badge from '../components/Badge';
import { KPISkeleton, Skeleton, TableSkeleton } from '../components/Skeleton';
import ErrorLogSection from '../components/ErrorLogSection';
import { useToast } from '../context/ToastContext';
import { formatDate, formatCurrency } from '../lib/utils';
import { db } from '../lib/firebase';
import { doc, getDoc, collection, getDocs, query, orderBy, limit, startAfter } from 'firebase/firestore';

const Dashboard = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const jobId = searchParams.get('job_id');
  const { addToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [job, setJob] = useState(null);
  const [records, setRecords] = useState([]);
  const [errors, setErrors] = useState([]);
  const [pageCursors, setPageCursors] = useState([null]);
  const [currentPage, setCurrentPage] = useState(0);

  const fetchErrors = async () => {
    try {
      const errorRef = collection(db, "analyses", jobId, "errors");
      const q = query(errorRef, limit(50));
      const snapshot = await getDocs(q);
      setErrors(snapshot.docs.map(d => d.data()));
    } catch (err) {
      console.error("Error fetching validation errors:", err);
    }
  };

  const fetchRecords = async (cursor = null, pageIdx = 0) => {
    setRecordsLoading(true);
    try {
      const recordsRef = collection(db, "analyses", jobId, "customers");
      let q = query(recordsRef, orderBy("risk_score", "desc"), limit(25));
      
      if (cursor) {
        q = query(recordsRef, orderBy("risk_score", "desc"), startAfter(cursor), limit(25));
      }
      
      const snapshot = await getDocs(q);
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setRecords(docs);
      
      // Save next cursor for the next page
      if (snapshot.docs.length === 25) {
        setPageCursors(prev => {
          const next = [...prev];
          next[pageIdx + 1] = snapshot.docs[snapshot.docs.length - 1];
          return next;
        });
      }
    } catch (err) {
      addToast("Error loading records", "error");
    } finally {
      setRecordsLoading(false);
    }
  };

  useEffect(() => {
    if (!jobId) return;
    
    const fetchSummary = async () => {
      try {
        setLoading(true);
        const docRef = doc(db, "analyses", jobId);
        const docSnap = await getDoc(docRef);
        
        if (!docSnap.exists()) {
          throw new Error('Analysis not found');
        }
        
        const data = docSnap.data();
        setJob(data);
        await Promise.all([
          fetchRecords(null, 0),
          fetchErrors()
        ]);
      } catch (err) {
        console.error('Fetch error:', err);
        addToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, [jobId]);

  const handlePageChange = (pageNum) => {
    const pageIdx = pageNum - 1;
    const cursor = pageCursors[pageIdx];
    setCurrentPage(pageIdx);
    fetchRecords(cursor, pageIdx);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    addToast('Link copied to clipboard', 'success');
  };

  if (!jobId || (!loading && !job)) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4 text-center">
        <AlertTriangle className="w-16 h-16 text-highRisk" />
        <h1 className="text-2xl font-medium text-slate-900 dark:text-white">Analysis not found</h1>
        <p className="text-slate-500 dark:text-slate-400">This job ID doesn't exist or may have expired.</p>
        <button onClick={() => navigate('/')} className="px-6 py-2 bg-primary text-white rounded-component hover:opacity-90 transition-opacity">Go to home</button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Job Metadata Bar */}
      <section className="bg-white dark:bg-slate-800 border-0.5 border-borderBeige dark:border-slate-700 rounded-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-2 bg-primary/5 rounded-lg">
            <FileText className="w-6 h-6 text-primary" />
          </div>
          <div>
            {loading ? <Skeleton className="h-6 w-48 mb-1" /> : <h2 className="font-medium text-slate-900 dark:text-white">{job.file_name}</h2>}
            <div className="flex items-center gap-3 text-xs text-slate-400">
              {loading ? <Skeleton className="h-3 w-32" /> : (
                <>
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> Analysed on {formatDate(job.uploaded_at)}</span>
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {job.total_records} records</span>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!loading && job.ai_used && <Badge variant="low" className="bg-blue-50 text-blue-600 border-blue-200">AI-powered analysis</Badge>}
          <button 
            onClick={handleShare}
            className="flex items-center gap-2 px-3 py-1.5 border-0.5 border-borderBeige dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-900 rounded-component transition-colors"
          >
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </section>

      {/* KPI Row */}
      <section>
        {loading ? <KPISkeleton /> : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KPICard label="Total Records" value={job.total_records} />
            <KPICard label="Duplicates Removed" value={job.duplicates_removed} />
            <KPICard label="FATF Flagged" value={(job.fatf_grey_count || 0) + (job.fatf_black_count || 0)} color={(job.fatf_grey_count || job.fatf_black_count) > 0 ? 'amber' : 'slate'} />
            <KPICard label="OFAC Flagged" value={(job.ofac_country_count || 0) + (job.ofac_name_confirmed_count || 0)} color={(job.ofac_country_count || job.ofac_name_confirmed_count) > 0 ? 'red' : 'slate'} />
          </div>
        )}
      </section>

      {/* Compliance Summary Cards */}
      {!loading && job && (
        <>
          {job.compliance_checked === false ? (
            <section className="bg-blue-50 dark:bg-blue-900/20 border-0.5 border-blue-200 dark:border-blue-800 rounded-card p-6 flex items-start gap-4">
              <Info className="w-6 h-6 text-blue-500 mt-1" />
              <div>
                <h3 className="font-medium text-blue-900 dark:text-blue-100">Compliance Check Skipped</h3>
                <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                  {job.compliance_skipped_reason || "We couldn't identify the necessary columns to perform FATF and OFAC checks."}
                </p>
              </div>
            </section>
          ) : (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ComplianceCard 
                title="FATF Watchlist" 
                icon={Shield} 
                items={[
                  { label: 'Black list countries', count: job.fatf_black_count || 0, variant: 'high' },
                  { label: 'Grey list countries', count: job.fatf_grey_count || 0, variant: 'medium' },
                  { label: 'Clean', count: job.total_records - (job.fatf_black_count || 0) - (job.fatf_grey_count || 0), variant: 'low' },
                ]}
                footer="Based on FATF list — Oct 2024"
              />
              <ComplianceCard 
                title="OFAC Sanctions" 
                icon={Shield} 
                items={[
                  { label: 'Sanctioned countries', count: job.ofac_country_count || 0, variant: 'high' },
                  { label: 'Name matches confirmed', count: job.ofac_name_confirmed_count || 0, variant: 'high' },
                  { label: 'Name matches possible', count: job.ofac_name_possible_count || 0, variant: 'medium' },
                ]}
                footer="Demo SDN list — not for regulatory use"
              />
            </section>
          )}

          {/* Risk Distribution Chat */}
          <section className="bg-white dark:bg-slate-800 border-0.5 border-borderBeige dark:border-slate-700 rounded-card p-5">
             <h3 className="font-medium text-slate-800 dark:text-slate-100 mb-2">Overall Risk Distribution</h3>
             <div className="flex flex-col items-center">
               <RiskDonut data={{
                 low: job.risk_low || 0,
                 medium: job.risk_medium || 0,
                 high: job.risk_high || 0
               }} />
               <div className="flex gap-4 text-xs font-medium mt-2">
                 <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-lowRisk" /> Low ({Math.round(((job.risk_low || 0)/job.total_records)*100)}%)</div>
                 <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-mediumRisk" /> Med ({Math.round(((job.risk_medium || 0)/job.total_records)*100)}%)</div>
                 <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-highRisk" /> High ({Math.round(((job.risk_high || 0)/job.total_records)*100)}%)</div>
               </div>
             </div>
          </section>

          {/* Validation Errors */}
          {job.total_errors_found > 0 && (
            <section>
              <ErrorLogSection errors={errors} totalErrors={job.total_errors_found} />
            </section>
          )}
          
          {/* Customer Data Table */}
          <section>
            <DataTable 
              data={records} 
              isLoading={recordsLoading}
              totalItems={job.total_records || 0}
              currentPage={currentPage + 1}
              onPageChange={handlePageChange}
              currency={job.detected_currency || "USD"}
              onDownload={() => {
                if (job.report_url) {
                  window.open(job.report_url, '_blank');
                } else {
                  addToast('Report is not ready yet', 'warning');
                }
              }} 
            />
          </section>
        </>
      )}

      {/* Compliance Disclaimer */}
      <footer className="text-center py-10 space-y-2 border-t-0.5 border-borderBeige dark:border-slate-700">
        <p className="text-xs text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Compliance data is based on the FATF watchlist (Oct 2024) and a demonstration
          OFAC SDN subset. This tool is built for portfolio and educational purposes only.
          For regulatory compliance, always verify against official real-time sources:
          <a href="https://www.fatf-gafi.org" target="_blank" className="mx-1 text-primary hover:underline">fatf-gafi.org</a> and 
          <a href="https://www.treasury.gov/ofac" target="_blank" className="mx-1 text-primary hover:underline">treasury.gov/ofac</a>
        </p>
      </footer>
    </div>
  );
};

export default Dashboard;
