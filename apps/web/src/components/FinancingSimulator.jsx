
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, ArrowRight, Info } from 'lucide-react';
import { Slider } from "@/components/ui/slider.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { BIENS_OFFICIELS } from '@/lib/constructionConstants.js';
import pb from '@/lib/pocketbaseClient.js';

// Valeurs par défaut (fallback)
const PRIX = {
  'PARCELLE': 15000000,
  'F3': 29700000,
  'F4': 35400000,
  'F4_R1': 48200000
};

// Calcule la mensualité via la formule d'amortissement
const calculerMensualite = (capital, tauxAnnuel, dureeAns) => {
  const tauxMensuel = tauxAnnuel / 100 / 12;
  const n = dureeAns * 12;
  if (tauxMensuel === 0) return capital / n;
  return Math.round(capital * tauxMensuel / (1 - Math.pow(1 + tauxMensuel, -n)));
};

const PRICING_DEFAULT = {
  'PARCELLE': {
    label: `${BIENS_OFFICIELS['PARCELLE'].label} — ${BIENS_OFFICIELS['PARCELLE'].surface} m²`,
    prix: PRIX['PARCELLE'],
    mensualite: 130173
  },
  'F3': {
    label: `${BIENS_OFFICIELS['F3'].label} — ${BIENS_OFFICIELS['F3'].surface} m²`,
    prix: PRIX['F3'],
    mensualite: 257744
  },
  'F4': {
    label: `${BIENS_OFFICIELS['F4'].label} — ${BIENS_OFFICIELS['F4'].surface} m²`,
    prix: PRIX['F4'],
    mensualite: 307209
  },
  'F4_R1': {
    label: `${BIENS_OFFICIELS['F4_R1'].label} — ${BIENS_OFFICIELS['F4_R1'].surface} m²`,
    prix: PRIX['F4_R1'],
    mensualite: 418291
  }
};

const FinancingSimulator = () => {
  const navigate = useNavigate();
  const [typologie, setTypologie] = useState('F3');
  const [salaireNet, setSalaireNet] = useState(500000);
  const [pricing, setPricing] = useState(PRICING_DEFAULT);

  const [results, setResults] = useState({
    tauxEndettement: 0,
    status: 'success'
  });

  // Chargement des paramètres depuis app_settings au montage
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const records = await pb.collection('app_settings').getFullList({ $autoCancel: false });
        const settingsMap = {};
        records.forEach(r => { settingsMap[r.key] = r.value; });

        const taux = parseFloat(settingsMap['taux_cbao']) || 6.8;
        const dureeVilla = parseInt(settingsMap['duree_villa']) || 20;
        const dureeParcelle = parseInt(settingsMap['duree_parcelle']) || 7;

        setPricing({
          'PARCELLE': {
            ...PRICING_DEFAULT['PARCELLE'],
            mensualite: calculerMensualite(PRIX['PARCELLE'], taux, dureeParcelle)
          },
          'F3': {
            ...PRICING_DEFAULT['F3'],
            mensualite: calculerMensualite(PRIX['F3'], taux, dureeVilla)
          },
          'F4': {
            ...PRICING_DEFAULT['F4'],
            mensualite: calculerMensualite(PRIX['F4'], taux, dureeVilla)
          },
          'F4_R1': {
            ...PRICING_DEFAULT['F4_R1'],
            mensualite: calculerMensualite(PRIX['F4_R1'], taux, dureeVilla)
          }
        });
      } catch (e) {
        // Silently fall back to default values
        console.warn('app_settings unavailable, using default pricing');
      }
    };
    loadSettings();
  }, []);

  useEffect(() => {
    const mensualite = pricing[typologie].mensualite;
    const tauxEndettementCalc = (mensualite / salaireNet) * 100;

    let status = 'success';
    if (tauxEndettementCalc > 60) status = 'destructive';
    else if (tauxEndettementCalc >= 45) status = 'warning';

    setResults({
      tauxEndettement: tauxEndettementCalc,
      status
    });
  }, [typologie, salaireNet, pricing]);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('fr-SN', {
      style: 'currency',
      currency: 'XOF',
      maximumFractionDigits: 0
    }).format(value);
  };

  const getBadgeInfo = (status) => {
    switch (status) {
      case 'success': return { color: 'bg-green-500', text: '🟢 Éligible (<45%)' };
      case 'warning': return { color: 'bg-orange-500', text: '🟠 Pré-qualification (45-60%)' };
      case 'destructive': return { color: 'bg-red-500', text: '🔴 Non éligible (>60%)' };
      default: return { color: 'bg-gray-500', text: 'Inconnu' };
    }
  };

  const badgeInfo = getBadgeInfo(results.status);

  const handleStartRegistration = () => {
    navigate('/inscription', { state: { preselectedTypology: typologie } });
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col lg:flex-row">

      {/* Left: Controls */}
      <div className="p-8 lg:p-10 lg:w-3/5 space-y-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <Calculator size={24} />
          </div>
          <h3 className="text-2xl font-bold text-slate-900">Simulateur de financement</h3>
        </div>

        <div className="space-y-4">
          <label className="text-sm font-bold text-slate-900">Typologie du bien</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(pricing).map(([key, data]) => (
              <button
                key={key}
                onClick={() => setTypologie(key)}
                className={`p-4 rounded-xl border text-left transition-all duration-200 ${typologie === key
                    ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                    : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                  }`}
              >
                <div className="font-bold text-slate-900 mb-1">{data.label}</div>
                <div className="text-xs text-slate-500 mb-2">Prix indicatif: {formatCurrency(data.prix)}</div>
                <div className="text-sm font-bold text-blue-600">{formatCurrency(data.mensualite)}/mois</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-900">Taux d'intérêt</label>
            <div className="h-12 px-4 flex items-center bg-slate-100 rounded-xl text-slate-500 font-medium cursor-not-allowed opacity-70">
              Taux préférentiel partenaire
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-900">Durée max</label>
            <div className="h-12 px-4 flex items-center bg-slate-100 rounded-xl text-slate-500 font-medium cursor-not-allowed opacity-70">
              20 ans
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-900">Financement</label>
            <div className="h-12 px-4 flex items-center bg-slate-100 rounded-xl text-slate-500 font-medium cursor-not-allowed opacity-70">
              Jusqu'à 100%
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-slate-200">
          <div className="flex justify-between items-end">
            <label className="text-base font-bold text-slate-900">Votre salaire net mensuel</label>
            <span className="text-xl font-bold text-blue-600">{formatCurrency(salaireNet)}</span>
          </div>
          <Slider
            value={[salaireNet]}
            min={150000}
            max={2000000}
            step={10000}
            onValueChange={(val) => setSalaireNet(val[0])}
            className="py-4"
          />
          <div className="flex justify-between text-xs text-slate-500 font-medium">
            <span>150 000 F</span>
            <span>2 000 000 F</span>
          </div>
        </div>
      </div>

      {/* Right: Results */}
      <div className="bg-[#1400FF] text-white p-8 lg:p-10 lg:w-2/5 flex flex-col justify-between">
        <div>
          <h3 className="text-xl font-bold mb-8 opacity-90">Résultats de la simulation</h3>

          <div className="space-y-8">
            <div className="p-6 bg-white/10 rounded-xl border border-white/20">
              <p className="text-sm font-medium opacity-90 mb-2 uppercase tracking-wider">Mensualité indicative</p>
              <p className="text-4xl font-bold text-white">{formatCurrency(pricing[typologie].mensualite)}</p>
              <p className="text-xs text-white/70 italic mt-2">Vos remboursements sont gérés directement par la banque partenaire — pas par CPI.</p>
              <p className="text-sm opacity-80 mt-2 font-medium">Pour {pricing[typologie].label}</p>
            </div>

            <div>
              <p className="text-sm font-medium opacity-80 mb-2 uppercase tracking-wider">Taux d'endettement</p>
              <div className="flex items-center gap-4">
                <p className="text-3xl font-bold">{results.tauxEndettement.toFixed(1)}%</p>
                <Badge className={`${badgeInfo.color} text-white border-none px-3 py-1 text-sm shadow-sm`}>
                  {badgeInfo.text}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-white/20">
          <p className="text-xs opacity-80 mb-6 leading-relaxed flex gap-2">
            <Info size={16} className="shrink-0" />
            Simulation purement indicative. L'éligibilité réelle et les conditions définitives seront fixées par la banque partenaire.
          </p>
          <Button
            onClick={handleStartRegistration}
            className="w-full bg-[#D38918] text-white hover:bg-[#b0935d] h-12 text-base font-bold gap-2 shadow-lg transition-all"
          >
            Commencer mon inscription <ArrowRight size={18} />
          </Button>
        </div>
      </div>

    </div>
  );
};

export default FinancingSimulator;
