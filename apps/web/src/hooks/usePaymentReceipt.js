
import { useState, useCallback } from 'react';
import pb from '@/lib/pocketbaseClient.js';
import { toast } from 'sonner';

export const usePaymentReceipt = () => {
  const [loading, setLoading] = useState(false);

  const getReceiptByEcheanceId = useCallback(async (echeanceId) => {
    try {
      const record = await pb.collection('payment_receipts').getFirstListItem(`echeancier_id="${echeanceId}"`, {
        $autoCancel: false
      });
      return record;
    } catch (error) {
      if (error.status !== 404) {
        console.error("Error fetching receipt:", error);
      }
      return null;
    }
  }, []);

  const downloadReceipt = useCallback(async (receiptId) => {
    setLoading(true);
    try {
      const receipt = await pb.collection('payment_receipts').getOne(receiptId, { $autoCancel: false });
      if (!receipt.pdf_url) throw new Error("PDF non disponible");
      
      const url = pb.files.getUrl(receipt, receipt.pdf_url);
      
      // Trigger download
      const link = document.createElement('a');
      link.href = url;
      link.download = `Recu_${receipt.numero_recu}.pdf`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      requestAnimationFrame(() => {
        if (document.body.contains(link)) document.body.removeChild(link);
      });
      
      toast.success("Reçu téléchargé avec succès");
      
      // Update status if needed
      if (receipt.statut === 'Généré') {
        await pb.collection('payment_receipts').update(receiptId, { statut: 'Téléchargé' }, { $autoCancel: false });
      }
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Erreur lors du téléchargement du reçu");
    } finally {
      setLoading(false);
    }
  }, []);

  const printReceipt = useCallback(async (receiptId) => {
    setLoading(true);
    try {
      const receipt = await pb.collection('payment_receipts').getOne(receiptId, { $autoCancel: false });
      if (!receipt.pdf_url) throw new Error("PDF non disponible");
      
      const url = pb.files.getUrl(receipt, receipt.pdf_url);
      window.open(url, '_blank');
      
      if (receipt.statut === 'Généré' || receipt.statut === 'Téléchargé') {
        await pb.collection('payment_receipts').update(receiptId, { statut: 'Imprimé' }, { $autoCancel: false });
      }
    } catch (error) {
      console.error("Print error:", error);
      toast.error("Erreur lors de l'ouverture du reçu");
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    getReceiptByEcheanceId,
    downloadReceipt,
    printReceipt
  };
};
