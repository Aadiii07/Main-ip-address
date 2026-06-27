import { Copy, FileJson, Save, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { saveReport } from '../services/api';
import { toPublicExportJson, formatCopyReport } from '../utils/reportExport';
import { generatePdfReport } from '../utils/pdfExport';

const ExportBar = ({ data, query }) => {
  const { isAuthenticated } = useAuth();

  const publicPayload = () => toPublicExportJson(data);

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(formatCopyReport(data));
      toast.success('Report copied to clipboard');
    } catch {
      toast.error('Failed to copy report');
    }
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(publicPayload(), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ip-report-${data?.ip || 'analysis'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('JSON report downloaded');
  };

  const downloadPdf = async () => {
    if (!data) {
      toast.error('No report data found');
      return;
    }
    const toastId = toast.loading('Generating PDF report…');
    try {
      await generatePdfReport(data);
      toast.success('PDF report downloaded', { id: toastId });
    } catch (e) {
      toast.error(e.message || 'PDF export failed', { id: toastId });
    }
  };

  const handleSave = async () => {
    if (!isAuthenticated) {
      toast.error('Sign in to save reports');
      return;
    }
    try {
      await saveReport({
        query: query || data?.ip,
        reportData: publicPayload(),
        aiSummary: data?.ai?.summary,
        riskLevel: data?.riskLevel,
        title: `Analysis: ${data?.ip}`,
      });
      toast.success('Report saved');
    } catch (e) {
      toast.error(e.message || 'Failed to save report');
    }
  };

  if (!data) return null;

  return (
    <div className="flex flex-wrap gap-2 justify-center">
      <button type="button" onClick={copyReport} className="btn-primary py-2 px-4 text-sm">
        <Copy size={16} /> Copy Report
      </button>
      <button type="button" onClick={downloadJson} className="btn-icon py-2 px-4 text-sm flex items-center gap-2">
        <FileJson size={16} /> Export JSON
      </button>
      <button type="button" onClick={downloadPdf} className="btn-icon py-2 px-4 text-sm flex items-center gap-2">
        <FileText size={16} /> Export PDF
      </button>
      <button type="button" onClick={handleSave} className="btn-icon py-2 px-4 text-sm flex items-center gap-2">
        <Save size={16} /> Save Analysis
      </button>
    </div>
  );
};

export default ExportBar;
