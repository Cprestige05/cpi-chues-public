import { useState, useCallback } from 'react';
import pb from '@/lib/pocketbaseClient';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

export const useRegistrations = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchRegistrations = useCallback(async (page = 1, pageSize = 25, filters = {}, sort = '-created') => {
    setLoading(true);
    setError(null);
    try {
      let filterString = [];
      
      if (filters.search) {
        filterString.push(`(firstName ~ "${filters.search}" || lastName ~ "${filters.search}" || ipn ~ "${filters.search}" || email ~ "${filters.search}" || phone ~ "${filters.search}")`);
      }
      if (filters.status && filters.status !== 'Tous') {
        filterString.push(`status = "${filters.status}"`);
      }
      if (filters.academy && filters.academy !== 'Toutes') {
        filterString.push(`academy = "${filters.academy}"`);
      }
      if (filters.program && filters.program !== 'Tous') {
        filterString.push(`program = "${filters.program}"`);
      }
      if (filters.propertyType && filters.propertyType !== 'Tous') {
        filterString.push(`propertyType = "${filters.propertyType}"`);
      }
      if (filters.dateStart) {
        filterString.push(`created >= "${filters.dateStart} 00:00:00"`);
      }
      if (filters.dateEnd) {
        filterString.push(`created <= "${filters.dateEnd} 23:59:59"`);
      }

      const result = await pb.collection('registrations').getList(page, pageSize, {
        filter: filterString.join(' && '),
        sort: sort,
        expand: 'commercialId',
        $autoCancel: false
      });

      return {
        items: result.items,
        totalItems: result.totalItems,
        totalPages: result.totalPages,
        page: result.page,
        pageSize: result.perPage
      };
    } catch (err) {
      console.error("Error fetching registrations:", err);
      setError(err.message);
      toast.error("Erreur lors du chargement des inscriptions");
      return { items: [], totalItems: 0, totalPages: 0, page: 1, pageSize };
    } finally {
      setLoading(false);
    }
  }, []);

  const getRegistrationStats = useCallback(async () => {
    try {
      // For a real app with thousands of records, we'd use a custom endpoint or separate count queries.
      // Here we fetch all to calculate stats, assuming manageable volume for this demo.
      const all = await pb.collection('registrations').getFullList({ fields: 'status', $autoCancel: false });
      
      return {
        total: all.length,
        nouvelle: all.filter(r => r.status === 'En attente' || !r.status).length,
        enCours: all.filter(r => r.status === 'En traitement').length,
        validee: all.filter(r => r.status === 'Approuvee' || r.status === 'Validée').length,
        refusee: all.filter(r => r.status === 'Rejetee' || r.status === 'Refusée').length
      };
    } catch (err) {
      console.error("Error fetching stats:", err);
      return { total: 0, nouvelle: 0, enCours: 0, validee: 0, refusee: 0 };
    }
  }, []);

  const updateRegistrationStatus = async (id, status, reason = '') => {
    try {
      const data = { status };
      if (reason) data.refusalReason = reason;
      
      await pb.collection('registrations').update(id, data, { $autoCancel: false });
      
      // Log action
      await pb.collection('registration_actions').create({
        registrationId: id,
        actionType: status === 'Rejetee' ? 'refused' : 'status_changed',
        actionDescription: `Statut changé en: ${status}${reason ? ` (Motif: ${reason})` : ''}`,
        performedBy: pb.authStore.model?.id
      }, { $autoCancel: false });
      
      toast.success("Statut mis à jour avec succès");
      return true;
    } catch (err) {
      toast.error("Erreur lors de la mise à jour du statut");
      return false;
    }
  };

  const assignCommercial = async (id, commercialId) => {
    try {
      await pb.collection('registrations').update(id, { commercialId }, { $autoCancel: false });
      
      await pb.collection('registration_actions').create({
        registrationId: id,
        actionType: 'assigned',
        actionDescription: `Assigné au commercial ID: ${commercialId}`,
        performedBy: pb.authStore.model?.id
      }, { $autoCancel: false });
      
      toast.success("Commercial assigné avec succès");
      return true;
    } catch (err) {
      toast.error("Erreur lors de l'assignation");
      return false;
    }
  };

  const bulkUpdateStatus = async (ids, status) => {
    setLoading(true);
    try {
      await Promise.all(ids.map(id => updateRegistrationStatus(id, status)));
      toast.success(`${ids.length} dossiers mis à jour`);
      return true;
    } catch (err) {
      toast.error("Erreur lors de la mise à jour en masse");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = (registrations, filename = 'inscriptions.xlsx') => {
    try {
      const data = registrations.map(r => ({
        'ID': r.id,
        'Date': new Date(r.created).toLocaleDateString('fr-FR'),
        'Nom': r.lastName,
        'Prénom': r.firstName,
        'IPN': r.ipn,
        'Email': r.email,
        'Téléphone': r.phone,
        'Académie': r.academy,
        'Programme': r.program,
        'Type de bien': r.propertyType,
        'Budget': r.monthlyBudget,
        'Statut': r.status || 'En attente'
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Inscriptions");
      XLSX.writeFile(wb, filename);
      toast.success("Export Excel réussi");
    } catch (err) {
      console.error("Export error:", err);
      toast.error("Erreur lors de l'export");
    }
  };

  return {
    loading,
    error,
    fetchRegistrations,
    getRegistrationStats,
    updateRegistrationStatus,
    assignCommercial,
    bulkUpdateStatus,
    exportToExcel
  };
};