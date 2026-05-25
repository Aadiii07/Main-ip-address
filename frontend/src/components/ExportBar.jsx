import { Copy, Download, FileJson, Save, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { saveReport } from '../services/api';
import { toPublicExportJson, formatCopyReport } from '../utils/reportExport';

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
    const el = document.getElementById('ip-report-export');
    if (!el) {
      toast.error('Report content not found');
      return;
    }

    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);

      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: document.documentElement.classList.contains('dark') ? '#0f172a' : '#f8fafc',
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const contentWidth = pageWidth - margin * 2;
      const imgHeight = (canvas.height * contentWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = margin;

      pdf.addImage(imgData, 'PNG', margin, position, contentWidth, imgHeight);
      heightLeft -= pageHeight - margin * 2;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight + margin;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', margin, position, contentWidth, imgHeight);
        heightLeft -= pageHeight - margin * 2;
      }

      pdf.save(`ip-report-${data?.ip || 'analysis'}.pdf`);
      toast.success('PDF report downloaded');
    } catch (e) {
      toast.error(e.message || 'PDF export failed');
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
