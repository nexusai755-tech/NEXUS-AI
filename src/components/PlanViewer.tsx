import { useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, AlertTriangle, CheckCircle2, EyeOff } from 'lucide-react';
import type { VerificationReport } from '../types/verification';

interface PlanViewerProps {
  imageUrl: string;
  fileName: string | null;
  report: VerificationReport;
}

export function PlanViewer({ imageUrl, fileName, report }: PlanViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  const handleZoomIn = () => setZoom((z) => Math.min(3.5, Number((z + 0.35).toFixed(2))));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.35).toFixed(2)));
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };
  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    setOffset({
      x: e.clientX - panStart.x,
      y: e.clientY - panStart.y,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    setIsPanning(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const legibilityBadge = () => {
    if (report.lisibilite === 'lisible') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          Document lisible
        </span>
      );
    }
    if (report.lisibilite === 'partiellement_illisible') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          Zones partiellement illisibles
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
        Image floue ou illisible
      </span>
    );
  };

  return (
    <aside className="bg-white border border-slate-200 rounded-lg overflow-hidden lg:sticky lg:top-20">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-slate-500 truncate">
            {fileName || 'Plan inspecté'}
          </p>
          <p className="text-sm font-semibold text-slate-900 truncate">
            {report.typePlanDetecte}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0 no-print">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            aria-label="Dézoomer"
            className="p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="font-mono text-xs tabular-nums text-slate-700 w-11 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 3.5}
            aria-label="Zoomer"
            className="p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={zoom === 1 && offset.x === 0 && offset.y === 0}
            aria-label="Réinitialiser la vue"
            className="p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`drafting-grid relative h-[340px] sm:h-[420px] lg:h-[480px] overflow-hidden flex items-center justify-center select-none ${
          zoom > 1 ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
        }`}
      >
        <img
          src={imageUrl}
          alt={`Plan analysé : ${report.typePlanDetecte}`}
          referrerPolicy="no-referrer"
          draggable={false}
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
          }}
          className="max-h-full max-w-full object-contain transition-transform duration-100 ease-out"
        />
        {zoom > 1 && (
          <span className="no-print absolute bottom-3 left-3 px-2.5 py-1 text-xs bg-slate-900/80 text-white rounded">
            Glissez pour déplacer le plan
          </span>
        )}
      </div>

      {/* Unboxed metadata footer */}
      <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
          {legibilityBadge()}
          <span aria-hidden="true">·</span>
          <span>
            Échelle : <strong className="font-medium text-slate-900">{report.echelleDetectee}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Orientation : <strong className="font-medium text-slate-900">{report.orientationDetectee}</strong>
          </span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          {report.resumeFactuel}
        </p>
      </div>
    </aside>
  );
}
