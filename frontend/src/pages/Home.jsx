import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import UploadZone from '../components/UploadZone';
import ColumnsAccordion from '../components/ColumnsAccordion';
import ProgressIndicator from '../components/ProgressIndicator';
import PrivacyBanner from '../components/PrivacyBanner';
import JobCard from '../components/JobCard';
import EmptyState from '../components/EmptyState';
import { getHistory, saveJobToHistory } from '../lib/utils';
import { useToast } from '../context/ToastContext';
import { db, storage } from '../lib/firebase';
import { doc, setDoc, updateDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';

const Home = () => {
  const [uploading, setUploading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [history, setHistory] = useState([]);
  const navigate = useNavigate();
  const { addToast } = useToast();

  useEffect(() => {
    setHistory(getHistory().slice(0, 5));
  }, []);

  const handleUpload = async (file) => {
    // Large File Warning Check (~50k rows check via rough size or line count)
    const text = await file.slice(0, 1024 * 1024).text(); // Read first 1MB
    const rowEstimate = (file.size / (text.split('\n').slice(0, 10).join('\n').length / 10));
    
    if (rowEstimate > 50000) {
      const confirm = window.confirm(`Your file has approximately ${Math.round(rowEstimate).toLocaleString()} rows. Processing may take several minutes. Continue?`);
      if (!confirm) return;
    }

    const jobId = uuidv4();
    const fileName = file.name;
    const fileSize = Math.round(file.size / 1024);
    const extension = fileName.split('.').pop().toLowerCase();

    setUploading(true);
    setCurrentStep(0);
    setProgress(0);

    try {
      // 1. Initialise Firestore doc
      await setDoc(doc(db, "analyses", jobId), {
        job_id: jobId,
        status: "uploading",
        file_name: fileName,
        file_size_kb: fileSize,
        file_extension: extension,
        uploaded_at: serverTimestamp(),
        processing_progress: 0,
        compliance_checked: false
      });

      // Update local history
      saveJobToHistory({
        job_id: jobId,
        file_name: fileName,
        uploaded_at: new Date().toISOString(),
        status: "uploading"
      });

      // 2. Upload to Storage
      const storageRef = ref(storage, `uploads/${jobId}/original.${extension}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed', 
        (snapshot) => {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          setProgress(pct);
        }, 
        (error) => { throw error; }, 
        async () => {
          // Success: update status to trigger backend
          await updateDoc(doc(db, "analyses", jobId), {
            status: "detecting_columns"
          });

          // 3. Trigger Backend
          const API_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000';
          fetch(`${API_URL}/api/process`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              job_id: jobId,
              storage_path: `uploads/${jobId}/original.${extension}`
            })
          });
        }
      );

      // 4. Listen for progress via onSnapshot
      const unsub = onSnapshot(doc(db, "analyses", jobId), (snapshot) => {
        const data = snapshot.data();
        if (!data) return;

        const statusMap = {
          "uploading": 0,
          "detecting_columns": 1,
          "validating": 1,
          "cleaning": 2,
          "compliance_check": 2,
          "scoring": 3,
          "saving": 3,
          "generating_report": 4,
          "done": 4,
          "failed": 4
        };

        setCurrentStep(statusMap[data.status] || 0);
        if (data.status !== "uploading") {
          setProgress(data.processing_progress || 0);
        }

        if (data.status === "done") {
          unsub();
          addToast('Analysis complete!', 'success');
          setTimeout(() => navigate(`/dashboard?job_id=${jobId}`), 1000);
        } else if (data.status === "failed") {
          unsub();
          setUploading(false);
          addToast(data.error_message || 'Processing failed', 'error');
        }
      });

    } catch (err) {
      setUploading(false);
      addToast(err.message, 'error');
    }
  };

  const handleSample = () => {
    const demoId = process.env.REACT_APP_DEMO_JOB_ID || 'DEMO_JOB_001';
    navigate(`/dashboard?job_id=${demoId}`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-16 pb-20">
      <PrivacyBanner />

      <section className="text-center space-y-6 pt-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="space-y-4"
        >
          <h1 className="text-5xl font-medium tracking-tight text-slate-900 dark:text-white">
            KYC Risk Analyser
          </h1>
          <p className="text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Upload customer data. Validate KYC fields. Identify compliance risk.
          </p>
          <div className="inline-block px-4 py-1 rounded-full border-0.5 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-sm font-normal">
            Open Portfolio Project — No login required
          </div>
        </motion.div>
      </section>

      <section className="space-y-8">
        {!uploading ? (
          <>
            <UploadZone onUploadSuccess={handleUpload} />
            
            <div className="flex flex-col items-center gap-6">
              <button 
                onClick={handleSample}
                className="text-slate-600 dark:text-slate-400 text-sm font-medium hover:text-primary transition-colors border-b border-transparent hover:border-primary"
              >
                Try with sample data — no file needed
              </button>
              
              <div className="w-full">
                <ColumnsAccordion />
              </div>
            </div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-10 bg-white dark:bg-slate-800 rounded-card border-0.5 border-borderBeige dark:border-slate-700"
          >
            <ProgressIndicator currentStep={currentStep} progress={progress} />
          </motion.div>
        )}
      </section>

      {!uploading && (
        <section className="space-y-6">
          <div className="flex justify-between items-end">
            <h2 className="text-lg font-medium text-slate-800 dark:text-slate-100">Recent analyses</h2>
            <button className="text-xs text-primary font-medium hover:underline" onClick={() => navigate('/history')}>View all</button>
          </div>

          <div className="space-y-3">
            {history.length > 0 ? (
              history.map(job => <JobCard key={job.job_id} job={job} />)
            ) : (
              <div className="bg-white dark:bg-slate-800 border-0.5 border-borderBeige dark:border-slate-700 rounded-card">
                <EmptyState 
                  message="No analyses yet" 
                  subtext="Upload a file above to get started." 
                />
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;
