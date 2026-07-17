
export const BIENS_OFFICIELS = {
  'PARCELLE': { label: 'Parcelle viabilisée', surface: 225 },
  'F3': { label: 'Villa F3', surface: 84 },
  'F4': { label: 'Villa F4', surface: 99 },
  'F4_R1': { label: 'Villa F4 R+1', surface: 135 }
};

export const ETAPES = [
  'Préparation du terrain',
  'Fondations',
  'Élévation des murs',
  'Toiture',
  'Second œuvre',
  'Finitions',
  'Réception'
];

export const getEtapeBadgeColor = (etape) => {
  switch (etape) {
    case 'Préparation du terrain':
      return 'bg-slate-100 text-slate-800';
    case 'Fondations':
      return 'bg-blue-100 text-blue-800';
    case 'Élévation des murs':
      return 'bg-orange-100 text-orange-800';
    case 'Toiture':
      return 'bg-purple-100 text-purple-800';
    case 'Second œuvre':
      return 'bg-indigo-100 text-indigo-800';
    case 'Finitions':
      return 'bg-green-100 text-green-800';
    case 'Réception':
      return 'bg-emerald-100 text-emerald-800';
    default:
      return 'bg-slate-100 text-slate-800';
  }
};

export const getEtapeBgColor = (etape) => {
  switch (etape) {
    case 'Préparation du terrain':
      return 'bg-slate-500';
    case 'Fondations':
      return 'bg-blue-600';
    case 'Élévation des murs':
      return 'bg-orange-600';
    case 'Toiture':
      return 'bg-purple-600';
    case 'Second œuvre':
      return 'bg-indigo-600';
    case 'Finitions':
      return 'bg-green-600';
    case 'Réception':
      return 'bg-emerald-600';
    default:
      return 'bg-slate-500';
  }
};
