
import React, { useState, useEffect } from 'react';
import pb from '@/lib/pocketbaseClient.js';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';

const STATUSES = [
  'Nouveau', 
  'En traitement', 
  'Validé CPI', 
  'Transmis à la CBAO', 
  'Approuvé CBAO', 
  'Contrat signé — documents déposés', 
  'Commande créée'
];

const SuperAdminConversionFunnel = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [maxCount, setMaxCount] = useState(0);

  useEffect(() => {
    const fetchFunnelData = async () => {
      try {
        const promises = STATUSES.map(statut => 
          pb.collection('registrations').getList(1, 1, { 
            filter: `status = "${statut}"`, 
            $autoCancel: false 
          })
        );

        const results = await Promise.allSettled(promises);
        
        const funnelData = STATUSES.map((statut, index) => {
          const res = results[index];
          return {
            statut,
            count: res.status === 'fulfilled' ? res.value.totalItems : 0
          };
        });

        const max = Math.max(...funnelData.map(d => d.count), 1); // Prevent division by zero
        
        setData(funnelData);
        setMaxCount(max);
      } catch (err) {
        console.error("Error fetching funnel data:", err);
        setError("Impossible de charger l'entonnoir de conversion.");
      } finally {
        setLoading(false);
      }
    };

    fetchFunnelData();
  }, []);

  const getGradientColor = (index, total) => {
    // Interpolate between #8B1A1A (Red) and #1D9E75 (Green)
    const ratio = index / (total - 1);
    
    const r1 = parseInt('8B', 16), g1 = parseInt('1A', 16), b1 = parseInt('1A', 16);
    const r2 = parseInt('1D', 16), g2 = parseInt('9E', 16), b2 = parseInt('75', 16);
    
    const r = Math.round(r1 + (r2 - r1) * ratio);
    const g = Math.round(g1 + (g2 - g1) * ratio);
    const b = Math.round(b1 + (b2 - b1) * ratio);
    
    return `rgb(${r}, ${g}, ${b})`;
  };

  if (error) {
    return (
      <Card className="border-destructive/20 shadow-sm">
        <CardContent className="p-6 flex items-center gap-3 text-destructive">
          <AlertTriangle size={20} />
          <p>{error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm border-border">
      <CardHeader className="pb-4 border-b border-border/50">
        <CardTitle className="text-lg font-bold text-foreground">Entonnoir de conversion des dossiers</CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-3 w-24 ml-auto" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {data.map((item, index) => {
              const width = `${(item.count / maxCount) * 100}%`;
              const color = getGradientColor(index, data.length);
              
              let conversionRate = null;
              if (index > 0) {
                const prevCount = data[index - 1].count;
                conversionRate = prevCount > 0 ? ((item.count / prevCount) * 100).toFixed(1) : 0;
              }

              return (
                <div key={item.statut} className="relative">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-1">
                    <div className="w-full sm:w-1/3 text-sm font-medium text-foreground truncate" title={item.statut}>
                      {item.statut.length > 28 ? item.statut.substring(0, 28) + '...' : item.statut}
                    </div>
                    <div className="w-full sm:w-2/3 flex items-center gap-3">
                      <div className="flex-1 h-8 bg-muted rounded-md overflow-hidden">
                        <div 
                          className="h-full rounded-md transition-all duration-1000 ease-out"
                          style={{ width: width === '0%' ? '4px' : width, backgroundColor: color }}
                        />
                      </div>
                      <div className="w-12 text-right font-bold text-foreground tabular-nums">
                        {item.count}
                      </div>
                    </div>
                  </div>
                  
                  {conversionRate !== null && (
                    <div className="flex justify-end pr-16">
                      <span className={`text-xs font-medium ${parseFloat(conversionRate) >= 50 ? 'text-[#1D9E75]' : 'text-orange-500'}`}>
                        ↳ {conversionRate}% de conversion
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SuperAdminConversionFunnel;
