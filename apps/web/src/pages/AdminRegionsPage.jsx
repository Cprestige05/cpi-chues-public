
import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { MapPin, Building2, ArrowRight, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import pb from '@/lib/pocketbaseClient.js';

const SENEGAL_REGIONS = [
  'Dakar', 'Thiès', 'Diourbel', 'Fatick', 'Kaolack', 'Kaffrine', 
  'Tambacounda', 'Kédougou', 'Ziguinchor', 'Sédhiou', 'Kolda', 
  'Saint-Louis', 'Louga', 'Matam'
];

const AdminRegionsPage = () => {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        const records = await pb.collection('programs').getFullList({
          sort: '-created',
          $autoCancel: false
        });
        setPrograms(records);
      } catch (error) {
        console.error("Error fetching programs:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPrograms();

    pb.collection('programs').subscribe('*', (e) => {
      if (e.action === 'create') {
        setPrograms(prev => [e.record, ...prev]);
      } else if (e.action === 'update') {
        setPrograms(prev => prev.map(p => p.id === e.record.id ? e.record : p));
      } else if (e.action === 'delete') {
        setPrograms(prev => prev.filter(p => p.id !== e.record.id));
      }
    });

    return () => {
      pb.collection('programs').unsubscribe('*');
    };
  }, []);

  const regionStats = useMemo(() => {
    const stats = {};
    SENEGAL_REGIONS.forEach(region => {
      stats[region] = programs.filter(p => p.region === region || p.localisation?.includes(region));
    });
    return stats;
  }, [programs]);

  return (
    <>
      <Helmet>
        <title>Régions & Sites | Admin CPI</title>
      </Helmet>

      <div className="bg-white border-b border-border px-8 py-6 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-bold text-[#8B1A1A]">Régions & Sites</h1>
          <p className="text-muted-foreground text-sm mt-1">Gérez la présence de CPI Immobilier à travers le Sénégal</p>
        </div>
        <Button asChild className="bg-[#8B1A1A] hover:bg-[#6B1414] text-white gap-2">
          <Link to="/admin/programmes">
            <Building2 size={16} />
            Voir tous les programmes
          </Link>
        </Button>
      </div>

      <div className="p-8 bg-[#F7F3EC] min-h-[calc(100vh-89px)]">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="animate-spin text-[#8B1A1A]" size={48} />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {SENEGAL_REGIONS.map((region) => {
              const regionPrograms = regionStats[region] || [];
              const hasPrograms = regionPrograms.length > 0;

              return (
                <Card key={region} className={`overflow-hidden transition-all duration-300 ${hasPrograms ? 'border-[#C8A96E] shadow-md hover:shadow-lg' : 'border-border/50 shadow-sm opacity-80'}`}>
                  <CardHeader className={`pb-4 ${hasPrograms ? 'bg-[#8B1A1A]/5' : 'bg-muted/30'}`}>
                    <div className="flex items-start justify-between">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${hasPrograms ? 'bg-[#8B1A1A] text-white' : 'bg-muted text-muted-foreground'}`}>
                        <MapPin size={20} />
                      </div>
                      <Badge variant={hasPrograms ? 'default' : 'secondary'} className={hasPrograms ? 'bg-[#C8A96E] hover:bg-[#b59863] text-white' : ''}>
                        {regionPrograms.length} programme{regionPrograms.length !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                    <CardTitle className="text-xl mt-4 text-foreground">{region}</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    {hasPrograms ? (
                      <div className="space-y-3">
                        {regionPrograms.slice(0, 3).map(prog => (
                          <div key={prog.id} className="flex items-center gap-2 text-sm">
                            <Building2 size={14} className="text-[#C8A96E] shrink-0" />
                            <span className="truncate font-medium text-foreground/80">{prog.titre}</span>
                          </div>
                        ))}
                        {regionPrograms.length > 3 && (
                          <p className="text-xs text-muted-foreground italic">
                            + {regionPrograms.length - 3} autre(s) programme(s)
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground italic py-2">
                        Aucun programme actif dans cette région pour le moment.
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default AdminRegionsPage;
