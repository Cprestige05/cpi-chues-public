import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import pb from '@/lib/pocketbaseClient.js';

export const usePayments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [totals, setTotals] = useState({
    displayed: 0,
    thisMonth: 0,
    thisYear: 0
  });

  const fetchPayments = useCallback(async (page = 1, filters = {}) => {
    setLoading(true);
    try {
      let filterConditions = [];
      
      if (filters.search) {
        filterConditions.push(`(clientName ~ "${filters.search}" || reference ~ "${filters.search}" || receiptNumber ~ "${filters.search}")`);
      }
      
      if (filters.status && filters.status !== 'Tous') {
        filterConditions.push(`status = "${filters.status}"`);
      }
      
      if (filters.program && filters.program !== 'Tous') {
        filterConditions.push(`programName = "${filters.program}"`);
      }

      // Date filtering
      const now = new Date();
      if (filters.period === 'Ce mois') {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().replace('T', ' ');
        filterConditions.push(`paymentDate >= "${startOfMonth}"`);
      } else if (filters.period === 'Mois précédent') {
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().replace('T', ' ');
        const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString().replace('T', ' ');
        filterConditions.push(`paymentDate >= "${startOfLastMonth}" && paymentDate <= "${endOfLastMonth}"`);
      } else if (filters.period === 'Cette année') {
        const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString().replace('T', ' ');
        filterConditions.push(`paymentDate >= "${startOfYear}"`);
      }

      const filterString = filterConditions.join(' && ');

      const result = await pb.collection('payments').getList(page, 20, {
        sort: '-paymentDate,-created',
        filter: filterString,
        $autoCancel: false
      });

      setPayments(result.items);
      setTotalItems(result.totalItems);

      // Calculate displayed total
      const displayedTotal = result.items.reduce((sum, item) => sum + (item.status !== 'Rejete' ? item.amount : 0), 0);

      // Fetch aggregates for month and year (simplified for performance, ideally done via a custom endpoint or view)
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().replace('T', ' ');
      const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString().replace('T', ' ');
      
      const [monthRecords, yearRecords] = await Promise.all([
        pb.collection('payments').getFullList({
          filter: `paymentDate >= "${startOfMonth}" && status != "Rejete"`,
          fields: 'amount',
          $autoCancel: false
        }),
        pb.collection('payments').getFullList({
          filter: `paymentDate >= "${startOfYear}" && status != "Rejete"`,
          fields: 'amount',
          $autoCancel: false
        })
      ]);

      setTotals({
        displayed: displayedTotal,
        thisMonth: monthRecords.reduce((sum, item) => sum + item.amount, 0),
        thisYear: yearRecords.reduce((sum, item) => sum + item.amount, 0)
      });

    } catch (error) {
      console.error("Error fetching payments:", error);
      toast.error("Erreur lors du chargement des paiements");
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Sync a validated payment to the echeancier:
   * - Find the oldest unpaid echeance for the client's orders
   * - Mark it as Payé
   * - Update order.paidAmount
   */
  const syncPaymentToEcheancier = async (payment) => {
    if (payment.status !== 'Validé') return;
    try {
      // Try to find the order by registrationId or clientName match
      let orders = [];
      if (payment.registrationId) {
        orders = await pb.collection('orders').getFullList({
          filter: `registrationId = "${payment.registrationId}"`,
          $autoCancel: false,
        }).catch(() => []);
      }
      if (!orders.length && payment.clientName) {
        orders = await pb.collection('orders').getFullList({
          filter: `clientName ~ "${payment.clientName}"`,
          $autoCancel: false,
        }).catch(() => []);
      }
      if (!orders.length) return;

      const order = orders[0];

      // Find oldest unpaid echeance
      const echeances = await pb.collection('echeancier').getList(1, 1, {
        filter: `order_id = "${order.id}" && statut = "À payer"`,
        sort: 'date_echeance',
        $autoCancel: false,
      }).catch(() => null);

      if (!echeances?.items?.length) return;

      const ech = echeances.items[0];
      await pb.collection('echeancier').update(ech.id, {
        statut: 'Payé',
        date_paiement: payment.paymentDate || new Date().toISOString().split('T')[0],
        montant_recu: payment.amount,
        reference_paiement: payment.reference || payment.receiptNumber || '',
      }, { $autoCancel: false });

      // Update order paidAmount
      const newPaid = (order.paidAmount || 0) + (payment.amount || 0);
      await pb.collection('orders').update(order.id, {
        paidAmount: newPaid,
      }, { $autoCancel: false });

      console.log(`[usePayments] Sync: écheance ${ech.id} → Payé, order paidAmount → ${newPaid}`);
    } catch (err) {
      console.warn('[usePayments] Sync payment→echeancier failed (non-blocking):', err);
    }
  };

  const createPayment = async (data) => {
    try {
      const record = await pb.collection('payments').create({
        ...data,
        createdBy: pb.authStore.model?.id
      }, { $autoCancel: false });

      // Sync to echeancier if validated
      await syncPaymentToEcheancier(record);

      toast.success(`Paiement enregistré — échéancier mis à jour automatiquement`);
      return record;
    } catch (error) {
      console.error("Error creating payment:", error);
      toast.error("Erreur lors de l'enregistrement du paiement");
      throw error;
    }
  };

  const updatePayment = async (id, data) => {
    try {
      const record = await pb.collection('payments').update(id, data, { $autoCancel: false });

      // Sync if status changed to Validé
      if (data.status === 'Validé') {
        await syncPaymentToEcheancier({ ...record, ...data });
      }

      toast.success("Paiement mis à jour");
      return record;
    } catch (error) {
      console.error("Error updating payment:", error);
      toast.error("Erreur lors de la mise à jour");
      throw error;
    }
  };

  const deletePayment = async (id) => {
    try {
      await pb.collection('payments').delete(id, { $autoCancel: false });
      toast.success("Paiement supprimé");
    } catch (error) {
      console.error("Error deleting payment:", error);
      toast.error("Erreur lors de la suppression");
      throw error;
    }
  };

  const exportToExcel = async (filters = {}) => {
    try {
      toast.info("Préparation de l'export...");

      const now = new Date();
      let filterConditions = [];

      if (filters.search) {
        filterConditions.push(`(clientName ~ "${filters.search}" || reference ~ "${filters.search}" || receiptNumber ~ "${filters.search}")`);
      }
      if (filters.status && filters.status !== 'Tous') {
        filterConditions.push(`status = "${filters.status}"`);
      }
      if (filters.program && filters.program !== 'Tous') {
        filterConditions.push(`programName = "${filters.program}"`);
      }

      // Apply the same period filter as in fetchPayments
      if (filters.period === 'Ce mois') {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().replace('T', ' ');
        filterConditions.push(`paymentDate >= "${startOfMonth}"`);
      } else if (filters.period === 'Mois précédent') {
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().replace('T', ' ');
        const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString().replace('T', ' ');
        filterConditions.push(`paymentDate >= "${startOfLastMonth}" && paymentDate <= "${endOfLastMonth}"`);
      } else if (filters.period === 'Cette année') {
        const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString().replace('T', ' ');
        filterConditions.push(`paymentDate >= "${startOfYear}"`);
      }

      const records = await pb.collection('payments').getFullList({
        sort: '-paymentDate',
        filter: filterConditions.join(' && '),
        $autoCancel: false
      });

      // Required columns: client name, programme, montant, date paiement, statut, numéro reçu
      const data = records.map(r => ({
        'Nom client':      r.clientName     || '-',
        'Programme':       r.programName    || '-',
        'Montant (XOF)':   r.amount         || 0,
        'Date paiement':   r.paymentDate    ? new Date(r.paymentDate).toLocaleDateString('fr-FR') : '-',
        'Statut':          r.status         || '-',
        'Numéro reçu':     r.receiptNumber  || '-',
        'Mode paiement':   r.paymentMode    || '-',
        'Référence':       r.reference      || '-',
        'Notes':           r.notes          || '-',
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);

      // Auto-width columns
      const colWidths = Object.keys(data[0] || {}).map(k => ({
        wch: Math.max(k.length, ...data.map(row => String(row[k] || '').length)) + 2
      }));
      worksheet['!cols'] = colWidths;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Paiements');

      const dateStr = now.toISOString().split('T')[0];
      XLSX.writeFile(workbook, `Export_Paiements_CPI_${dateStr}.xlsx`);
      toast.success(`Export réussi — ${records.length} paiement(s) exporté(s)`);
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Erreur lors de l'exportation");
    }
  };

  return {
    payments,
    loading,
    totalItems,
    totals,
    fetchPayments,
    createPayment,
    updatePayment,
    deletePayment,
    exportToExcel
  };
};