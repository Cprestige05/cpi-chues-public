
import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Zap, UserCheck, FileText, HardHat, Package, BarChart3,
  Bell, Users, Building2, Home, Settings, CreditCard
} from 'lucide-react';

const actions = [
  {
    label: 'Nouvelles inscriptions',
    description: 'Valider les dossiers en attente',
    icon: UserCheck,
    to: '/superadmin/nouvelles-inscriptions',
    color: '#8B1A1A',
    bg: 'bg-[#8B1A1A]/10',
    urgent: true,
  },
  {
    label: 'Documents manquants',
    description: 'Dossiers bloqués par docs',
    icon: FileText,
    to: '/superadmin/documents-manquants',
    color: '#E07B20',
    bg: 'bg-orange-100',
    urgent: true,
  },
  {
    label: 'Alertes & Messages',
    description: 'Messages clients non lus',
    icon: Bell,
    to: '/superadmin/notifications',
    color: '#378ADD',
    bg: 'bg-[#378ADD]/10',
  },
  {
    label: 'Suivi chantier',
    description: 'Mettre à jour l\'avancement',
    icon: HardHat,
    to: '/superadmin/suivi',
    color: '#1D9E75',
    bg: 'bg-[#1D9E75]/10',
  },
  {
    label: 'Commandes',
    description: 'Gérer les commandes actives',
    icon: Package,
    to: '/superadmin/commandes',
    color: '#9B59B6',
    bg: 'bg-purple-100',
  },
  {
    label: 'Paiements',
    description: 'Suivi des encaissements',
    icon: CreditCard,
    to: '/superadmin/paiements',
    color: '#C8A96E',
    bg: 'bg-[#C8A96E]/10',
  },
  {
    label: 'Rapports',
    description: 'Analyses et exports',
    icon: BarChart3,
    to: '/superadmin/rapports',
    color: '#2C3E50',
    bg: 'bg-slate-100',
  },
  {
    label: 'Clients',
    description: 'Tous les dossiers clients',
    icon: Users,
    to: '/superadmin/clients',
    color: '#1D9E75',
    bg: 'bg-[#1D9E75]/10',
  },
  {
    label: 'Programmes',
    description: 'Gérer le catalogue',
    icon: Building2,
    to: '/superadmin/programmes',
    color: '#378ADD',
    bg: 'bg-[#378ADD]/10',
  },
  {
    label: 'Biens',
    description: 'Lots et disponibilités',
    icon: Home,
    to: '/superadmin/biens',
    color: '#8B1A1A',
    bg: 'bg-[#8B1A1A]/10',
  },
  {
    label: 'Utilisateurs',
    description: 'Accès et permissions',
    icon: Users,
    to: '/superadmin/utilisateurs',
    color: '#E07B20',
    bg: 'bg-orange-100',
  },
  {
    label: 'Paramètres',
    description: 'Configuration système',
    icon: Settings,
    to: '/superadmin/parametres',
    color: '#6B7280',
    bg: 'bg-gray-100',
  },
];

const SuperAdminQuickActions = () => (
  <Card className="shadow-sm border-border">
    <CardHeader className="pb-4 border-b border-border/50">
      <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
        <Zap className="text-[#C8A96E]" size={20} />
        Actions rapides
      </CardTitle>
    </CardHeader>
    <CardContent className="pt-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {actions.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className="relative group flex flex-col items-start gap-2 p-3.5 rounded-xl border border-border bg-background hover:border-[#C8A96E]/60 hover:shadow-md transition-all duration-200"
          >
            {action.urgent && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            )}
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${action.bg}`}>
              <action.icon size={18} style={{ color: action.color }} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground group-hover:text-[#8B1A1A] transition-colors leading-tight">
                {action.label}
              </p>
              <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">{action.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </CardContent>
  </Card>
);

export default SuperAdminQuickActions;
