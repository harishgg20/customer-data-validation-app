export const formatNumber = (num) => {
  return new Intl.NumberFormat().format(num);
};

export const formatCurrency = (val, currency = "UNKNOWN") => {
  if (val === null || val === undefined || isNaN(val) || val === "") return "0.00";
  const num = parseFloat(String(val).replace(/,/g, ''));
  
  if (currency === "INR") {
    const formatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
    return formatter.format(num);
  }
  
  const symbolMap = { "USD": "$", "EUR": "\u20AC", "GBP": "\u00A3" };
  const symbol = symbolMap[currency] || "";
  
  return `${symbol}${num.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
};

export const formatDate = (date) => {
  if (!date) return "N/A";
  try {
    const d = date?.seconds ? new Date(date.seconds * 1000) : new Date(date);
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch (e) {
    return "N/A";
  }
};

export const getRiskVariant = (score) => {
  if (score < 30) return 'low';
  if (score < 70) return 'medium';
  return 'high';
};

export const saveJobToHistory = (job) => {
  const history = JSON.parse(localStorage.getItem('kyc_history') || '[]');
  // Avoid duplicates
  if (history.find(h => h.job_id === job.job_id)) return;
  const newHistory = [job, ...history].slice(0, 20);
  localStorage.setItem('kyc_history', JSON.stringify(newHistory));
};

export const getHistory = () => {
  return JSON.parse(localStorage.getItem('kyc_history') || '[]');
};
