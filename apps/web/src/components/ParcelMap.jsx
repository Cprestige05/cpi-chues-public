
import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

const STATUS_CONFIG = {
  libre:          { color: '#22c55e', label: 'Libre' },
  reservee:       { color: '#f97316', label: 'Réservée' },
  vendue:         { color: '#ef4444', label: 'Vendue' },
  construite:     { color: '#ef4444', label: 'Construite' },
  en_construction:{ color: '#3b82f6', label: 'En construction' },
};

function getStatus(reg) {
  if (!reg) return 'libre';
  const s = (reg.status || '').toLowerCase();
  if (s.includes('commande créée') || s.includes('contrat signé')) return 'vendue';
  if (s.includes('accord cbao') || s.includes('validé') || s.includes('transmis')) return 'reservee';
  if (s.includes('construction')) return 'en_construction';
  return 'reservee';
}

const COLS = 10;
const CELL_W = 54;
const CELL_H = 40;
const GAP = 4;
const PAD = 16;

const ParcelMap = ({ isAdmin = false }) => {
  const { isAdmin: authIsAdmin, isSuperAdmin } = useAuth();
  const showClient = authIsAdmin || isSuperAdmin || isAdmin;

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tooltip, setTooltip] = useState(null); // { x, y, parcel }
  const [popup, setPopup] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const regs = await pb.collection('registrations').getFullList({
          $autoCancel: false,
          fields: 'id,lot_number,parcelle,status,userId,expand',
        }).catch(() => []);

        // Build parcels list; fill gaps with "libre" slots
        const maxLot = Math.max(50, ...regs.map(r => parseInt(r.lot_number || r.parcelle || 0) || 0));
        const total = Math.max(maxLot, regs.length + 10);

        const map = {};
        regs.forEach(r => {
          const num = parseInt(r.lot_number || r.parcelle) || null;
          if (num) map[num] = r;
        });

        const result = [];
        for (let i = 1; i <= total; i++) {
          result.push({
            number: i,
            registration: map[i] || null,
            status: map[i] ? getStatus(map[i]) : 'libre',
          });
        }
        setParcels(result);
      } catch (e) {
        console.warn('ParcelMap load error', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  const rows = Math.ceil(parcels.length / COLS);
  const svgW = PAD * 2 + COLS * CELL_W + (COLS - 1) * GAP;
  const svgH = PAD * 2 + rows * CELL_H + (rows - 1) * GAP;

  const handleMouseEnter = (e, parcel) => {
    const rect = e.currentTarget.closest('svg').getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    setTooltip({ x: px, y: py, parcel });
  };

  const handleMouseLeave = () => setTooltip(null);

  const handleClick = (parcel) => setPopup(popup?.number === parcel.number ? null : parcel);

  return (
    <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-foreground text-lg">Carte des parcelles</h3>
        <span className="text-xs text-muted-foreground">{parcels.length} parcelles</span>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-5">
        {Object.entries(STATUS_CONFIG).map(([key, { color, label }]) => (
          <div key={key} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: color }} />
            <span className="text-xs text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>

      {/* SVG Map */}
      <div className="overflow-x-auto relative">
        <svg
          width={svgW}
          height={svgH}
          className="block"
          onMouseLeave={handleMouseLeave}
        >
          {parcels.map((parcel, idx) => {
            const col = idx % COLS;
            const row = Math.floor(idx / COLS);
            const x = PAD + col * (CELL_W + GAP);
            const y = PAD + row * (CELL_H + GAP);
            const cfg = STATUS_CONFIG[parcel.status] || STATUS_CONFIG.libre;
            const isSelected = popup?.number === parcel.number;

            return (
              <g key={parcel.number}>
                <rect
                  x={x}
                  y={y}
                  width={CELL_W}
                  height={CELL_H}
                  rx={4}
                  fill={cfg.color}
                  fillOpacity={isSelected ? 1 : 0.8}
                  stroke={isSelected ? '#1e293b' : 'transparent'}
                  strokeWidth={isSelected ? 2 : 0}
                  style={{ cursor: 'pointer', transition: 'fill-opacity 0.15s' }}
                  onMouseEnter={(e) => handleMouseEnter(e, parcel)}
                  onMouseLeave={handleMouseLeave}
                  onClick={() => handleClick(parcel)}
                />
                <text
                  x={x + CELL_W / 2}
                  y={y + CELL_H / 2 + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="10"
                  fontWeight="600"
                  fill="white"
                  style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                  {parcel.number}
                </text>
              </g>
            );
          })}

          {/* Tooltip */}
          {tooltip && (
            <g>
              <rect
                x={Math.min(tooltip.x + 8, svgW - 130)}
                y={Math.max(tooltip.y - 36, 4)}
                width={120}
                height={32}
                rx={6}
                fill="white"
                stroke="#e2e8f0"
                strokeWidth={1}
                filter="drop-shadow(0 2px 4px rgba(0,0,0,0.1))"
              />
              <text
                x={Math.min(tooltip.x + 8, svgW - 130) + 8}
                y={Math.max(tooltip.y - 36, 4) + 12}
                fontSize="10"
                fontWeight="600"
                fill="#1e293b"
              >
                Lot #{tooltip.parcel.number}
              </text>
              <text
                x={Math.min(tooltip.x + 8, svgW - 130) + 8}
                y={Math.max(tooltip.y - 36, 4) + 24}
                fontSize="9"
                fill="#64748b"
              >
                {STATUS_CONFIG[tooltip.parcel.status]?.label || tooltip.parcel.status}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Popup */}
      {popup && (
        <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4">
          <div>
            <p className="font-bold text-foreground">Lot #{popup.number}</p>
            <p className="text-sm text-muted-foreground mt-1">
              Statut : <span className="font-semibold text-foreground">{STATUS_CONFIG[popup.status]?.label}</span>
            </p>
            {showClient && popup.registration && (
              <p className="text-sm text-muted-foreground mt-0.5">
                Client ID : <span className="font-mono text-xs">{popup.registration.userId}</span>
              </p>
            )}
            {showClient && popup.registration?.status && (
              <p className="text-sm text-muted-foreground mt-0.5">
                Dossier : <span className="font-semibold">{popup.registration.status}</span>
              </p>
            )}
          </div>
          <button
            onClick={() => setPopup(null)}
            className="text-muted-foreground hover:text-foreground text-lg leading-none mt-0.5"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
};

export default ParcelMap;
