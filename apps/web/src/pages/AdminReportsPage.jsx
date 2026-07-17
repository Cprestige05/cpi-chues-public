
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { 
  FileText, Download, BarChart3, Users, 
  DollarSign, AlertTriangle, Loader2 
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { 
  generateMonthlyReportPDF, generateMonthlyReportExcel, 
  generateDossiersExcel, generateFinancialReportExcel, 
  generateOverdueReportExcel, generateCBAOReportExcel,
  downloadPDF, downloadExcel 
} from '@/lib/reportGenerator.js';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const AdminReportsPage = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generating, setGenerating] = useState(null);
  const [data, setData] = useState({
    stats: null,
    registrations: [],
    orders: [],
    echeanciers: [],
    paymentReceipts: []
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        console.log("Fetching report data...");
        const [regs, ords, echs, receipts] = await Promise.all([
          pb.collection('registrations').getFullList({ $autoCancel: false }).catch(() => []),
          pb.collection('orders').getFullList({ $autoCancel: false }).catch(() => []),
          pb.collection('echeancier').getFullList({ expand: 'order_id,order_id.registrationId', $autoCancel: false }).catch(() => []),
          pb.collection('payment_receipts').getFullList({ expand: 'order_id', $autoCancel: false }).catch(() => [])
        ]);

        // Mock stats object for the PDF generator since we removed the /stats API dependency
        const mockStats = {
          kpisOperationnels: {
            totalInscrits: regs.length,
            commandesActives: ords.filter(o => o.status === 'Commande créée' || o.status === 'Construction en cours' || o.status === 'EnCours').length,
            paiementsEnRetardCount: echs.filter(e => e.statut === 'Retard').length
          },
          kpisFinanciers: {
            revenusThisMonth: receipts.reduce((sum, r) => sum + (r.montant_paye || 0), 0),
            revenusThisYear: receipts.reduce((sum, r) => sum + (r.montant_paye || 0), 0)
          }
        };

        setData({
          stats: mockStats,
          registrations: regs,
          orders: ords,
          echeanciers: echs,
          paymentReceipts: receipts
        });
      } catch (err) {
        console.error("Error fetching report data:", err);
        setError("Impossible de charger les données pour les rapports. Veuillez vérifier votre connexion.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getFormattedDate = () => {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}_${String(d.getMonth() + 1).padStart(2, '0')}_${d.getFullYear()}`;
  };

  const getMonthYear = () => {
    const d = new Date();
    return `${String(d.getMonth() + 1).padStart(2, '0')}_${d.getFullYear()}`;
  };

  const handleGenerateMonthlyReportPDF = () => {
    setGenerating('monthly_pdf');
    setTimeout(() => {
      try {
        const doc = generateMonthlyReportPDF(data.stats, getMonthYear());
        downloadPDF(doc, `Rapport_Mensuel_${getMonthYear()}.pdf`);
      } catch (e) {
        console.error("PDF generation error:", e);
      } finally {
        setGenerating(null);
      }
    }, 500);
  };

  const handleGenerateMonthlyReportExcel = async () => {
    setGenerating('monthly_excel');
    try {
      const wb = generateMonthlyReportExcel(data.stats, getMonthYear());
      await downloadExcel(wb, `Rapport_Mensuel_${getMonthYear()}.xlsx`);
    } catch (e) {
      console.error("Excel generation error:", e);
    } finally {
      setGenerating(null);
    }
  };

  const handleGenerateDossiersExcel = async () => {
    setGenerating('dossiers');
    try {
      const wb = generateDossiersExcel(data.registrations);
      await downloadExcel(wb, `Dossiers_${getFormattedDate()}.xlsx`);
    } catch (e) {
      console.error("Excel generation error:", e);
    } finally {
      setGenerating(null);
    }
  };

  const handleGenerateFinancialReport = async () => {
    setGenerating('financial');
    try {
      const wb = generateFinancialReportExcel(data.paymentReceipts, data.echeanciers);
      await downloadExcel(wb, `Rapport_Financier_${getFormattedDate()}.xlsx`);
    } catch (e) {
      console.error("Excel generation error:", e);
    } finally {
      setGenerating(null);
    }
  };

  const handleGenerateOverdueReport = async () => {
    setGenerating('overdue');
    try {
      const today = new Date();
      const overdue = data.echeanciers.filter(ech => 
        ech.statut !== 'Payé' && new Date(ech.date_echeance) < today
      );
      const wb = generateOverdueReportExcel(overdue);
      await downloadExcel(wb, `Rapport_Retards_${getFormattedDate()}.xlsx`);
    } catch (e) {
      console.error("Excel generation error:", e);
    } finally {
      setGenerating(null);
    }
  };

  const handleGenerateCBAOReport = async () => {
    setGenerating('cbao');
    try {
      const cbaoDossiers = data.registrations.filter(reg => 
        ['Pré-approuvé', 'Accord CBAO', 'Signé'].includes(reg.status)
      );
      const wb = generateCBAOReportExcel(cbaoDossiers);
      await downloadExcel(wb, `Rapport_CBAO_${getFormattedDate()}.xlsx`);
    } catch (e) {
      console.error("Excel generation error:", e);
    } finally {
      setGenerating(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 p-8">
      <Helmet>
        <title>Rapports & Exports | Administration</title>
      </Helmet>

      <div className="border-b border-border pb-6">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Rapports & Exports</h1>
        <p className="text-muted-foreground mt-1">Générez et téléchargez les rapports d'activité au format PDF ou Excel.</p>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl flex items-center gap-3">
          <AlertTriangle size={20} />
          <p>{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Rapport mensuel global */}
        <Card className="shadow-sm border-border">
          <CardHeader>
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-4">
              <BarChart3 size={24} />
            </div>
            <CardTitle>Rapport mensuel global</CardTitle>
            <CardDescription>Synthèse des KPIs opérationnels et financiers du mois en cours.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-3">
            <Button 
              variant="outline" 
              className="flex-1 gap-2" 
              onClick={handleGenerateMonthlyReportPDF}
              disabled={generating !== null || !!error}
            >
              {generating === 'monthly_pdf' ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
              PDF
            </Button>
            <Button 
              variant="outline" 
              className="flex-1 gap-2" 
              onClick={handleGenerateMonthlyReportExcel}
              disabled={generating !== null || !!error}
            >
              {generating === 'monthly_excel' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              Excel
            </Button>
          </CardContent>
        </Card>

        {/* Card 2: Liste dossiers filtrée */}
        <Card className="shadow-sm border-border">
          <CardHeader>
            <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mb-4">
              <Users size={24} />
            </div>
            <CardTitle>Liste des dossiers</CardTitle>
            <CardDescription>Export complet de toutes les inscriptions avec leurs informations détaillées.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              variant="outline" 
              className="w-full gap-2" 
              onClick={handleGenerateDossiersExcel}
              disabled={generating !== null || !!error}
            >
              {generating === 'dossiers' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              Exporter en Excel
            </Button>
          </CardContent>
        </Card>

        {/* Card 3: Rapport financier */}
        <Card className="shadow-sm border-border">
          <CardHeader>
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mb-4">
              <DollarSign size={24} />
            </div>
            <CardTitle>Rapport financier</CardTitle>
            <CardDescription>Historique détaillé de tous les paiements et reçus générés.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              variant="outline" 
              className="w-full gap-2" 
              onClick={handleGenerateFinancialReport}
              disabled={generating !== null || !!error}
            >
              {generating === 'financial' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              Exporter en Excel
            </Button>
          </CardContent>
        </Card>

        {/* Card 4: Rapport retards */}
        <Card className="shadow-sm border-border">
          <CardHeader>
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center mb-4">
              <AlertTriangle size={24} />
            </div>
            <CardTitle>Rapport des retards</CardTitle>
            <CardDescription>Liste des échéances non payées ayant dépassé leur date limite.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              variant="outline" 
              className="w-full gap-2" 
              onClick={handleGenerateOverdueReport}
              disabled={generating !== null || !!error}
            >
              {generating === 'overdue' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              Exporter en Excel
            </Button>
          </CardContent>
        </Card>

        {/* Card 5: Rapport CBAO */}
        <Card className="shadow-sm border-border">
          <CardHeader>
            <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center mb-4">
              <FileText size={24} />
            </div>
            <CardTitle>Rapport CBAO</CardTitle>
            <CardDescription>Dossiers en cours de traitement bancaire avec calcul d'éligibilité.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              variant="outline" 
              className="w-full gap-2" 
              onClick={handleGenerateCBAOReport}
              disabled={generating !== null || !!error}
            >
              {generating === 'cbao' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              Exporter en Excel
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminReportsPage;
