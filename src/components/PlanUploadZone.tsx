import { useRef, useState } from 'react';
import { Upload, FileImage, ArrowRight, RotateCcw } from 'lucide-react';
import type { PlanDocumentType } from '../types/verification';

export interface SamplePlanOption {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  planType: PlanDocumentType;
  notes: string;
}

export const SAMPLE_PLANS: SamplePlanOption[] = [
  {
    id: 'floor-plan-t3',
    title: "Plan d'étage — Appartement T3",
    subtitle: 'Échelle 1:50 · Pièces, cotes partielles, cuisine et salle de bain',
    imageUrl: '/src/assets/images/sample_floor_plan_1795895575178.jpg',
    planType: 'plan_etage',
    notes: 'Vérifier la cohérence des surfaces, la cuisine et la salle de bain.',
  },
  {
    id: 'section-aa',
    title: "Coupe longitudinale AA'",
    subtitle: 'Échelle 1:50 · Niveaux R+1, charpente et cotes verticales',
    imageUrl: '/src/assets/images/sample_section_plan_1795895576832.jpg',
    planType: 'coupe',
    notes: 'Vérifier les hauteurs sous plafond, épaisseurs et annotations illisibles.',
  },
];

interface PlanUploadZoneProps {
  selectedPreviewUrl: string | null;
  selectedFileName: string | null;
  planTypeHint: PlanDocumentType;
  notes: string;
  isAnalyzing: boolean;
  errorMessage: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileSelected: (file: File) => void;
  onSelectSample: (sample: SamplePlanOption) => void;
  onPlanTypeChange: (type: PlanDocumentType) => void;
  onNotesChange: (notes: string) => void;
  onStartAnalysis: () => void;
  onClearSelection: () => void;
}

const PLAN_TYPE_OPTIONS: { value: PlanDocumentType; label: string }[] = [
  { value: 'automatique', label: 'Détection automatique' },
  { value: 'plan_etage', label: "Plan d'étage" },
  { value: 'coupe', label: 'Coupe' },
  { value: 'plan_masse', label: 'Plan de masse' },
];

export function PlanUploadZone({
  selectedPreviewUrl,
  selectedFileName,
  planTypeHint,
  notes,
  isAnalyzing,
  errorMessage,
  fileInputRef,
  onFileSelected,
  onSelectSample,
  onPlanTypeChange,
  onNotesChange,
  onStartAnalysis,
  onClearSelection,
}: PlanUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [failedSamples, setFailedSamples] = useState<Record<string, boolean>>({});
  const dropZoneRef = useRef<HTMLDivElement | null>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  return (
    <section id="import-plan" className="py-10 md:py-14">
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="max-w-3xl mb-10">
          <p className="text-sm font-medium text-blue-700 mb-2">
            Contrôle technique avant rendu ou dépôt de dossier
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance mb-3">
            Vérifiez vos plans d&apos;architecture avant la remise
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Téléversez une photo ou une exportation de votre plan d&apos;étage, coupe ou plan de masse.
            L&apos;assistant relève uniquement les cotes absentes, les contradictions de surface, les
            étiquettes manquantes et les points à contrôler, avec un examen précis de la cuisine et de la salle de bain.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileInputChange}
          className="sr-only"
          aria-label="Sélectionner une image de plan d'architecture"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Primary Dropzone / Selected Plan Panel */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
            {!selectedPreviewUrl ? (
              <div
                ref={dropZoneRef}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex-1 min-h-[320px] rounded-md border border-dashed transition-colors flex flex-col items-center justify-center text-center p-8 ${
                  isDragging
                    ? 'border-blue-700 bg-blue-50/60'
                    : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
                }`}
              >
                <div className="w-12 h-12 rounded-md bg-white border border-slate-200 flex items-center justify-center text-blue-700 mb-4">
                  <Upload className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-lg font-semibold text-slate-900 mb-1">
                  Déposez la photo de votre plan ici
                </h2>
                <p className="text-sm text-slate-600 max-w-md mb-6">
                  Formats acceptés : JPG, PNG ou WEBP. Veillez à ce que les cotes et le cartouche soient nets pour éviter les zones illisibles.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 cursor-pointer"
                >
                  Choisir une image sur l&apos;appareil
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Document prêt pour vérification</p>
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {selectedFileName || 'Plan sélectionné'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClearSelection}
                    disabled={isAnalyzing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Changer d&apos;image
                  </button>
                </div>

                <div className="drafting-grid border border-slate-200 rounded-md overflow-hidden h-64 flex items-center justify-center p-3">
                  <img
                    src={selectedPreviewUrl}
                    alt="Aperçu du plan sélectionné pour vérification"
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
            )}

            {/* Configuration controls */}
            <div className="mt-6 pt-6 border-t border-slate-200 space-y-4">
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">
                  Type de document
                </span>
                <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-md">
                  {PLAN_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onPlanTypeChange(opt.value)}
                      disabled={isAnalyzing}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        planTypeHint === opt.value
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="verification-notes"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Précision optionnelle (niveau, zone ou contrainte à contrôler)
                </label>
                <input
                  id="verification-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => onNotesChange(e.target.value)}
                  disabled={isAnalyzing}
                  placeholder="Ex. : Niveau R+1, vérifier l'accessibilité de la salle d'eau et la cote du couloir"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {errorMessage}
                </div>
              )}

              <div className="flex items-center justify-between gap-4 pt-1">
                <p className="text-xs text-slate-500">
                  Aucun jugement esthétique · Contrôle strict des cotes et étiquettes
                </p>
                <button
                  type="button"
                  onClick={onStartAnalysis}
                  disabled={!selectedPreviewUrl || isAnalyzing}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isAnalyzing ? 'Analyse en cours...' : 'Lancer la vérification'}
                  {!isAnalyzing && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel: Sample Plans for Immediate Testing */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 mb-1">
                Tester avec un plan d&apos;exercice
              </h2>
              <p className="text-sm text-slate-600 mb-5">
                Chargez un exemple de dessin technique pour observer comment l&apos;assistant repère les incohérences de surface et les cotes manquantes.
              </p>

              <div className="space-y-4">
                {SAMPLE_PLANS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onSelectSample(sample)}
                    disabled={isAnalyzing}
                    className="w-full text-left group border border-slate-200 hover:border-blue-700 rounded-md p-3 transition-colors flex items-center gap-4 bg-slate-50/50 hover:bg-blue-50/30 disabled:opacity-50 cursor-pointer"
                  >
                    <div className="w-24 h-20 rounded bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {!failedSamples[sample.id] ? (
                        <img
                          src={sample.imageUrl}
                          alt={sample.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedSamples((prev) => ({ ...prev, [sample.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FileImage className="w-6 h-6 text-slate-400" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-800 transition-colors">
                        {sample.title}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 leading-snug">
                        {sample.subtitle}
                      </p>
                      <p className="text-xs font-medium text-blue-700 mt-2">
                        Charger et analyser →
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-900 mb-2">
                Structure du tableau généré
              </p>
              <div className="text-xs text-slate-600 space-y-1.5">
                <p>01. Dimensions manquantes ou incohérentes (calculs &amp; pièces humides)</p>
                <p>02. Informations manquantes (murs, matériaux, Nord, hauteurs)</p>
                <p>03. Points à vérifier par l&apos;utilisateur (couloirs, portes, évacuations)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
