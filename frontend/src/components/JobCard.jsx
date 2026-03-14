import React from 'react';
import { motion } from 'framer-motion';
import { FileText, ChevronRight, Calendar, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Badge from './Badge';
import { formatDate } from '../lib/utils';

const JobCard = ({ job }) => {
  const navigate = useNavigate();

  return (
    <motion.div 
      whileHover={{ scale: 1.01 }}
      className="bg-white dark:bg-slate-800 border-0.5 border-borderBeige dark:border-slate-700 p-4 rounded-card flex items-center gap-6 group hover:border-primary transition-all cursor-pointer"
      onClick={() => navigate(`/dashboard?job_id=${job.job_id}`)}
    >
      <div className="p-3 bg-primary/5 rounded-lg group-hover:bg-primary/10 transition-colors">
        <FileText className="w-6 h-6 text-primary" />
      </div>
      
      <div className="flex-1 space-y-1">
        <h4 className="font-medium text-slate-800 dark:text-slate-100 truncate">{job.fileName}</h4>
        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(job.timestamp)}</span>
          <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {job.recordCount} records</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="low">{job.lowCount || 0}</Badge>
        <Badge variant="medium">{job.mediumCount || 0}</Badge>
        <Badge variant="high">{job.highCount || 0}</Badge>
      </div>

      <div className="p-2 text-slate-300 group-hover:text-primary transition-colors">
        <ChevronRight className="w-5 h-5" />
      </div>
    </motion.div>
  );
};

export default JobCard;
