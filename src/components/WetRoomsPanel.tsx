import { AlertCircle, CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';
import type { RoomDimensionAudit } from '../types/verification';

interface WetRoomsPanelProps {
  cuisine: RoomDimensionAudit;
  salleDeBain: RoomDimensionAudit;
}

const STATUS_META: Record<
  RoomDimensionAudit['statut'],
  { label: string; textClass: string; Icon: typeof CheckCircle2 }
> = {
  coherent: {
    label: 'Cotes cohérentes',
    textClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  incomplet: {
    label: 'Dimensions incomplètes',
    textClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  incoherence_detectee: {
    label: 'Incohérence détectée',
    textClass: 'text-red-700',
    Icon: AlertCircle,
  },
  illisible: {
    label: 'Zone illisible',
    textClass: 'text-red-700',
    Icon: AlertCircle,
  },
  non_identifiee: {
    label: 'Pièce non identifiée sur ce document',
    textClass: 'text-slate-600',
    Icon: HelpCircle,
  },
};

function RoomAuditColumn({
  title,
  audit,
}: {
  title: string;
  audit: RoomDimensionAudit;
}) {
  const meta = STATUS_META[audit.statut] || STATUS_META.incomplet;
  const Icon = meta.Icon;

  return (
    <div className="p-5">
      <div className="flex items-center justify-between gap-4 mb-3">
        <h3 className="font-display text-base font-semibold text-slate-900">
          {title}
        </h3>
        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.textClass} whitespace-nowrap shrink-0`}>
          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
          {meta.label}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-4 py-2.5 border-y border-slate-100 text-xs mb-3">
        <div>
          <dt className="text-slate-500 mb-0.5">Dimensions relevées</dt>
          <dd className="font-mono tabular-nums font-medium text-slate-900">
            {audit.dimensionsRelevees}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500 mb-0.5">Surface indiquée</dt>
          <dd className="font-mono tabular-nums font-medium text-slate-900">
            {audit.surfaceIndiquee}
          </dd>
        </div>
      </dl>

      <p className="text-sm text-slate-700 leading-relaxed">
        {audit.observation}
      </p>
    </div>
  );
}

export function WetRoomsPanel({ cuisine, salleDeBain }: WetRoomsPanelProps) {
  return (
    <section
      id="pieces-humides"
      aria-labelledby="wet-rooms-heading"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="wet-rooms-heading"
          className="font-display text-base font-semibold text-slate-900"
        >
          Contrôle dédié : Cuisine et Salle de bain
        </h2>
        <span className="text-xs text-slate-500">
          Vérification exacte des cotes, surfaces et équipements techniques
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <RoomAuditColumn title="Cuisine" audit={cuisine} />
        <RoomAuditColumn title="Salle de bain" audit={salleDeBain} />
      </div>
    </section>
  );
}
