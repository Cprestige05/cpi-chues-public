import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import pb from '@/lib/pocketbaseClient.js';
import { Button } from "@/components/ui/button";

const ExportClientsModal = () => {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const records = await pb.collection('registrations').getFullList({
        sort: '-created',
        $autoCancel: false
      });

      const data = records.map(r => ({
        'IPN': r.ipn,
        'Nom': r.lastName,
        'Prénom': r.firstName,
        'Email': r.email,
        'Téléphone': r.phone,
        'WhatsApp': r.whatsapp || '-',
        'Académie': r.academy,
        'Programme': r.program,
        'Type de bien': r.propertyType,
        'Budget Mensuel': r.monthlyBudget,
        'Date inscription': new Date(r.created).toLocaleDateString('fr-FR'),
        'Statut': r.status
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Clients");
      
      XLSX.writeFile(workbook, `Clients_CPI_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success("Export réussi !");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Erreur lors de l'exportation");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button onClick={handleExport} disabled={isExporting} variant="outline" className="gap-2">
      {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
      Exporter Excel
    </Button>
  );
};

export default ExportClientsModal;