
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, FileWarning, Users, ArrowRight } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { Skeleton } from "@/components/ui/skeleton";

const AdminAlerts = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    enAttente: 0,
    docsManquants: 0,
    nouveaux: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const dateStr = sevenDaysAgo.toISOString().replace('T', ' ');

        const [attenteRes, docsRes, nouveauxRes] = await Promise.all([
          pb.collection('registrations').getList(1, 1, {
            filter: `status = 'En traitement' && updated < '${dateStr}'`,
            $autoCancel: false
          }),
          pb.collection('registrations').getList(1, 1, {
            filter: `documents_manquants != '' && documents_manquants != null`,
            $autoCancel: false
          }),
          pb.collection('registrations').getList(1, 1, {
            filter: `created >= '${dateStr}'`,
            $autoCancel: false
          })
        ]);

        setStats({
          enAttente: attenteRes.totalItems,
          docsManquants: docsRes.totalItems,
          nouveaux: nouveauxRes.totalItems
        });
      } catch (err) {
        console.error("Error fetching alerts", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAlerts();
  }, []);

  if (loading) {
    return <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"><Skeleton className="h-32 rounded-2xl"/><Skeleton className="h-32 rounded-2xl"/><Skeleton className="h-32 rounded-2xl"/></div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {/* Alert 1 */}
      <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col justify-between shadow-sm relative overflow-hidden group">
        <div className="absolute -right-4 -top-4 bg-red-100 rounded-full w-24 h-24 opacity-50 group-hover:scale-110 transition-transform" />
        <div className="flex items-center justify-between mb-4 relative z-10">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
            <AlertTriangle size={20} />
          </div>
          <span className="text-3xl font-display font-bold text-red-700">{stats.enAttente}</span>
        </div>
        <div className="relative z-10">
          <h3 className="font-bold text-red-900 mb-1">Dossiers en attente (7+ jours)</h3>
          <button onClick={() => navigate('/admin/dossiers-en-attente')} className="text-sm font-bold text-red-700 flex items-center gap-1 hover:underline">
            Voir la liste <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Alert 2 */}
      <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 flex flex-col justify-between shadow-sm relative overflow-hidden group">
        <div className="absolute -right-4 -top-4 bg-orange-100 rounded-full w-24 h-24 opacity-50 group-hover:scale-110 transition-transform" />
        <div className="flex items-center justify-between mb-4 relative z-10">
          <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
            <FileWarning size={20} />
          </div>
          <span className="text-3xl font-display font-bold text-orange-700">{stats.docsManquants}</span>
        </div>
        <div className="relative z-10">
          <h3 className="font-bold text-orange-900 mb-1">Documents manquants</h3>
          <button onClick={() => navigate('/admin/documents-manquants')} className="text-sm font-bold text-orange-700 flex items-center gap-1 hover:underline">
            Voir la liste <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Alert 3 */}
      <div className="bg-green-50 border border-green-200 rounded-2xl p-5 flex flex-col justify-between shadow-sm relative overflow-hidden group">
        <div className="absolute -right-4 -top-4 bg-green-100 rounded-full w-24 h-24 opacity-50 group-hover:scale-110 transition-transform" />
        <div className="flex items-center justify-between mb-4 relative z-10">
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
            <Users size={20} />
          </div>
          <span className="text-3xl font-display font-bold text-green-700">{stats.nouveaux}</span>
        </div>
        <div className="relative z-10">
          <h3 className="font-bold text-green-900 mb-1">Nouvelles inscriptions (7j)</h3>
          <button onClick={() => navigate('/admin/nouvelles-inscriptions')} className="text-sm font-bold text-green-700 flex items-center gap-1 hover:underline">
            Voir la liste <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminAlerts;
