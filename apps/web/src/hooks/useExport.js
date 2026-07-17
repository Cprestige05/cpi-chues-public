
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

export const useExport = () => {
  const convertToCSV = (data) => {
    if (!data || !data.length) return '';
    const headers = Object.keys(data[0]);
    const csvRows = [];
    
    // Add headers
    csvRows.push(headers.map(h => `"${String(h).replace(/"/g, '""')}"`).join(','));
    
    // Add rows
    for (const row of data) {
      const values = headers.map(header => {
        const val = row[header] === null || row[header] === undefined ? '' : String(row[header]);
        return `"${val.replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(','));
    }
    
    return csvRows.join('\n');
  };

  const exportToCSV = (data, filename) => {
    try {
      if (!data || !data.length) {
        toast.error("Aucune donnée à exporter");
        return;
      }
      
      const csvString = convertToCSV(data);
      // Add BOM for Excel UTF-8 compatibility
      const blob = new Blob(['\uFEFF' + csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      requestAnimationFrame(() => {
        if (document.body.contains(link)) document.body.removeChild(link);
        URL.revokeObjectURL(url);
      });
      
      toast.success("Export CSV réussi");
    } catch (error) {
      console.error("Erreur lors de l'export CSV:", error);
      toast.error("Erreur lors de l'export CSV");
    }
  };

  const exportToExcel = (data, filename) => {
    try {
      if (!data || !data.length) {
        toast.error("Aucune donnée à exporter");
        return;
      }
      
      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Données");
      XLSX.writeFile(workbook, filename);
      
      toast.success("Export Excel réussi");
    } catch (error) {
      console.error("Erreur lors de l'export Excel:", error);
      toast.error("Erreur lors de l'export Excel");
    }
  };

  return { exportToCSV, exportToExcel, convertToCSV };
};
