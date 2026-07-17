
import React, { useState, useEffect } from 'react';
import pb from '@/lib/pocketbaseClient.js';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts';

const COLORS = {
  'Parcelle 225m²': '#8B1A1A',
  'Villa F3 84m²': '#C8A96E',
  'Villa F4 99m²': '#378ADD',
  'Villa F4 R+1 135m²': '#1D9E75',
  'Autre': '#9CA3AF'
};

const SuperAdminPropertyTypeChart = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPropertyTypes = async () => {
      try {
        const orders = await pb.collection('orders').getFullList({
          fields: 'type_bien,surface',
          $autoCancel: false
        });

        const counts = {
          'Parcelle 225m²': 0,
          'Villa F3 84m²': 0,
          'Villa F4 99m²': 0,
          'Villa F4 R+1 135m²': 0,
          'Autre': 0
        };

        orders.forEach(order => {
          const type = order.type_bien?.toLowerCase() || '';
          const surface = order.surface || 0;

          if (type.includes('parcelle')) {
            counts['Parcelle 225m²']++;
          } else if (type.includes('villa')) {
            if (surface <= 85) counts['Villa F3 84m²']++;
            else if (surface <= 100) counts['Villa F4 99m²']++;
            else if (surface > 100) counts['Villa F4 R+1 135m²']++;
            else counts['Autre']++;
          } else {
            counts['Autre']++;
          }
        });

        const chartData = Object.entries(counts)
          .filter(([_, value]) => value > 0)
          .map(([name, value]) => ({ name, value }));

        setData(chartData);
      } catch (err) {
        console.error("Error fetching property type data:", err);
        setError("Impossible de charger la répartition des biens.");
      } finally {
        setLoading(false);
      }
    };

    fetchPropertyTypes();
  }, []);

  if (error) {
    return (
      <Card className="border-destructive/20 shadow-sm h-full">
        <CardContent className="p-6 flex items-center gap-3 text-destructive">
          <AlertTriangle size={20} />
          <p>{error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm border-border h-full flex flex-col">
      <CardHeader className="pb-4 border-b border-border/50">
        <CardTitle className="text-lg font-bold text-foreground">Répartition des commandes par type de bien</CardTitle>
      </CardHeader>
      <CardContent className="pt-6 flex-1 min-h-[300px] flex items-center justify-center">
        {loading ? (
          <Skeleton className="w-48 h-48 rounded-full" />
        ) : data.length === 0 ? (
          <p className="text-muted-foreground">Aucune commande enregistrée.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minHeight={250}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="45%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[entry.name] || COLORS['Autre']} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value) => [`${value} commande(s)`, 'Total']}
                contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend 
                verticalAlign="bottom" 
                height={36}
                iconType="circle"
                wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default SuperAdminPropertyTypeChart;
