
import React, { useState, useEffect } from 'react';
import pb from '@/lib/pocketbaseClient.js';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const SuperAdminMonthlyChart = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMonthlyData = async () => {
      try {
        const records = await pb.collection('registrations').getFullList({
          sort: 'created',
          fields: 'created,status',
          $autoCancel: false
        });

        // Generate last 12 months array to ensure no gaps
        const last12Months = [];
        const today = new Date();
        for (let i = 11; i >= 0; i--) {
          const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
          const monthStr = d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
          last12Months.push({ month: monthStr, count: 0, rawDate: d });
        }

        // Group records
        records.forEach(record => {
          const d = new Date(record.created);
          const monthStr = d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
          
          const monthObj = last12Months.find(m => m.month === monthStr);
          if (monthObj) {
            monthObj.count += 1;
          }
        });

        setData(last12Months);
      } catch (err) {
        console.error("Error fetching monthly chart data:", err);
        setError("Impossible de charger le graphique mensuel.");
      } finally {
        setLoading(false);
      }
    };

    fetchMonthlyData();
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
        <CardTitle className="text-lg font-bold text-foreground">Inscriptions mensuelles — 12 derniers mois</CardTitle>
      </CardHeader>
      <CardContent className="pt-6 flex-1 min-h-[300px]">
        {loading ? (
          <Skeleton className="w-full h-full min-h-[250px] rounded-lg" />
        ) : (
          <ResponsiveContainer width="100%" height="100%" minHeight={250}>
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B1A1A" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8B1A1A" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis 
                dataKey="month" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 12, fill: '#6B7280' }} 
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 12, fill: '#6B7280' }} 
              />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                labelStyle={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px' }}
                itemStyle={{ color: '#8B1A1A', fontWeight: '600' }}
                formatter={(value) => [`${value} inscription(s)`, 'Total']}
              />
              <Area 
                type="monotone" 
                dataKey="count" 
                stroke="#8B1A1A" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorCount)" 
                activeDot={{ r: 6, fill: '#8B1A1A', stroke: '#fff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default SuperAdminMonthlyChart;
