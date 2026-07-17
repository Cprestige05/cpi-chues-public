
import React, { useState, useEffect } from 'react';
import pb from '@/lib/pocketbaseClient.js';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Wallet, CreditCard, BarChart2 } from 'lucide-react';

const fmt = (n) =>
  new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(n || 0);

const SuperAdminFinancialKPIs = () => {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState({
    caTotal: 0,
    caPaid: 0,
    caRemaining: 0,
    orderCount: 0,
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const orders = await pb.collection('orders').getFullList({
          fields: 'montant_total,totalPrice,paidAmount',
          $autoCancel: false,
        });

        let caTotal = 0;
        let caPaid = 0;

        orders.forEach(o => {
          const total = o.montant_total || o.totalPrice || 0;
          const paid  = o.paidAmount || 0;
          caTotal += total;
          caPaid  += paid;
        });

        setKpis({
          caTotal,
          caPaid,
          caRemaining: caTotal - caPaid,
          orderCount: orders.length,
        });
      } catch (e) {
        console.error('[SuperAdminFinancialKPIs]', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const pct = kpis.caTotal > 0 ? Math.round((kpis.caPaid / kpis.caTotal) * 100) : 0;

  const cards = [
    {
      label: 'CA total (commandes)',
      value: fmt(kpis.caTotal),
      icon: TrendingUp,
      color: '#8B1A1A',
      bg: 'bg-[#8B1A1A]/10',
    },
    {
      label: 'Montant encaissé',
      value: fmt(kpis.caPaid),
      icon: Wallet,
      color: '#1D9E75',
      bg: 'bg-[#1D9E75]/10',
    },
    {
      label: 'Reste à recouvrer',
      value: fmt(kpis.caRemaining),
      icon: CreditCard,
      color: '#C8A96E',
      bg: 'bg-[#C8A96E]/10',
    },
    {
      label: 'Commandes actives',
      value: kpis.orderCount.toLocaleString('fr-FR'),
      icon: BarChart2,
      color: '#378ADD',
      bg: 'bg-[#378ADD]/10',
    },
  ];

  return (
    <Card className="shadow-sm border-border">
      <CardHeader className="pb-4 border-b border-border/50">
        <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
          <TrendingUp className="text-[#C8A96E]" size={20} />
          Synthèse financière
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c) => (
            <div key={c.label} className="flex items-start gap-3 p-3 rounded-xl bg-muted/30 border border-border">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${c.bg}`}>
                <c.icon size={20} style={{ color: c.color }} />
              </div>
              <div className="min-w-0">
                {loading ? (
                  <Skeleton className="h-5 w-20 mb-1" />
                ) : (
                  <p className="text-sm font-bold text-foreground truncate" style={{ color: c.color }}>
                    {c.value}
                  </p>
                )}
                <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">{c.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        {!loading && kpis.caTotal > 0 && (
          <div className="mt-5">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>Taux de recouvrement</span>
              <span className="font-bold text-foreground">{pct}%</span>
            </div>
            <div className="h-2.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${pct}%`, backgroundColor: pct >= 70 ? '#1D9E75' : pct >= 40 ? '#C8A96E' : '#8B1A1A' }}
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SuperAdminFinancialKPIs;
