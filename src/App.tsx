import { useCallback, useRef, useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { PlanUploadZone, type SamplePlanOption } from './components/PlanUploadZone';
import { PlanViewer } from './components/PlanViewer';
import { WetRoomsPanel } from './components/WetRoomsPanel';
import { VerificationTable } from './components/VerificationTable';
import { MethodologySection } from './components/MethodologySection';
import type { PlanDocumentType, VerificationReport } from './types/verification';

interface SelectedImagePayload {
  previewUrl: string;
  base64: string;
  mimeType: string;
  fileName: string;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.readAsDataURL(blob);
  });
}

function extractBase64Parts(dataUrl: string, fallbackMime: string) {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return { mimeType: fallbackMime, base64: dataUrl };
  }
  return { mimeType: match[1], base64: match[2] };
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedImage, setSelectedImage] = useState<SelectedImagePayload | null>(null);
  const [planTypeHint, setPlanTypeHint] = useState<PlanDocumentType>('automatique');
  const [notes, setNotes] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [report, setReport] = useState<VerificationReport | null>(null);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  const runVerification = useCallback(
    async (
      imagePayload: SelectedImagePayload,
      typeHint: PlanDocumentType,
      userNotes: string
    ) => {
      setIsAnalyzing(true);
      setErrorMessage(null);
      setReport(null);
      setCheckedIds({});

      try {
        const res = await fetch('/api/analyze-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: imagePayload.base64,
            mimeType: imagePayload.mimeType,
            planTypeHint: typeHint,
            notes: userNotes,
          }),
        });

        const data = (await res.json()) as { report?: VerificationReport; error?: string };
        if (!res.ok || !data.report) {
          throw new Error(data.error || "L'analyse du plan a échoué.");
        }

        setReport(data.report);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Une erreur est survenue lors de la vérification du plan.';
        setErrorMessage(msg);
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  const handleFileSelected = async (file: File) => {
    setErrorMessage(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Format non pris en charge. Utilisez une image JPG, PNG ou WEBP.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setErrorMessage('Le fichier dépasse la taille maximale de 15 Mo.');
      return;
    }

    try {
      const dataUrl = await readBlobAsDataUrl(file);
      const { mimeType, base64 } = extractBase64Parts(dataUrl, file.type);
      setSelectedImage({
        previewUrl: dataUrl,
        base64,
        mimeType,
        fileName: file.name,
      });
      setReport(null);
    } catch {
      setErrorMessage("Impossible de charger l'image sélectionnée.");
    }
  };

  const handleSelectSample = async (sample: SamplePlanOption) => {
    setErrorMessage(null);
    setPlanTypeHint(sample.planType);
    setNotes(sample.notes);

    try {
      const response = await fetch(sample.imageUrl);
      if (!response.ok) {
        throw new Error('Impossible de charger le plan exemple.');
      }
      const blob = await response.blob();
      const dataUrl = await readBlobAsDataUrl(blob);
      const { mimeType, base64 } = extractBase64Parts(dataUrl, blob.type || 'image/jpeg');
      const payload: SelectedImagePayload = {
        previewUrl: dataUrl,
        base64,
        mimeType,
        fileName: sample.title,
      };
      setSelectedImage(payload);
      await runVerification(payload, sample.planType, sample.notes);
    } catch {
      setErrorMessage("Impossible de charger l'image du plan d'exercice.");
    }
  };

  const handleStartAnalysis = () => {
    if (!selectedImage || isAnalyzing) return;
    void runVerification(selectedImage, planTypeHint, notes);
  };

  const handleResetWorkspace = () => {
    setSelectedImage(null);
    setReport(null);
    setErrorMessage(null);
    setCheckedIds({});
    setPlanTypeHint('automatique');
    setNotes('');
  };

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleToggleChecked = (id: string) => {
    setCheckedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        hasReport={Boolean(report) || isAnalyzing}
        onResetWorkspace={handleResetWorkspace}
        onTriggerUpload={handleTriggerUpload}
      />

      <main className="flex-1">
        {!report && !isAnalyzing && (
          <PlanUploadZone
            selectedPreviewUrl={selectedImage?.previewUrl || null}
            selectedFileName={selectedImage?.fileName || null}
            planTypeHint={planTypeHint}
            notes={notes}
            isAnalyzing={isAnalyzing}
            errorMessage={errorMessage}
            fileInputRef={fileInputRef}
            onFileSelected={handleFileSelected}
            onSelectSample={handleSelectSample}
            onPlanTypeChange={setPlanTypeHint}
            onNotesChange={setNotes}
            onStartAnalysis={handleStartAnalysis}
            onClearSelection={handleResetWorkspace}
          />
        )}

        {/* Loading State matching the 2-column workbench geometry */}
        {isAnalyzing && selectedImage && (
          <section className="py-10" aria-busy="true" aria-live="polite">
            <div className="max-w-[1400px] mx-auto px-6">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    Vérification du document en cours
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Lecture des cotes, contrôle des surfaces, examen de la cuisine et de la salle de bain...
                  </p>
                </div>
                <span className="font-mono text-xs text-blue-700 font-medium">
                  Analyse technique active
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4">
                  <div className="drafting-grid h-[380px] rounded flex items-center justify-center p-3">
                    <img
                      src={selectedImage.previewUrl}
                      alt="Plan en cours d'inspection"
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain opacity-80"
                    />
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-6">
                  <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 animate-pulse">
                    <div className="h-4 w-56 bg-slate-200 rounded" />
                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <div className="h-20 bg-slate-100 rounded" />
                      <div className="h-20 bg-slate-100 rounded" />
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 animate-pulse">
                    <div className="h-4 w-64 bg-slate-200 rounded" />
                    <div className="h-10 bg-slate-100 rounded" />
                    <div className="h-10 bg-slate-100 rounded" />
                    <div className="h-10 bg-slate-100 rounded" />
                    <div className="h-10 bg-slate-100 rounded" />
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Verification Workbench Results */}
        {report && selectedImage && !isAnalyzing && (
          <section className="py-8 md:py-10">
            <div className="max-w-[1400px] mx-auto px-6">
              <div className="mb-6 pb-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                    <span>Rapport de vérification</span>
                    <span aria-hidden="true">·</span>
                    <span>{report.typePlanDetecte}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {report.dimensionsManquantesOuIncoherentes.length +
                        report.informationsManquantes.length +
                        report.pointsAVerifier.length}{' '}
                      points relevés
                    </span>
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                    Liste de points à vérifier
                  </h1>
                </div>

                <div className="flex items-center gap-3 no-print">
                  <button
                    type="button"
                    onClick={handleResetWorkspace}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Vérifier un autre plan
                  </button>
                </div>
              </div>

              {report.lisibilite !== 'lisible' && report.avertissementLisibilite && (
                <div
                  role="alert"
                  className={`mb-6 p-4 rounded-lg border flex items-start gap-3 ${
                    report.lisibilite === 'illisible'
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-sm leading-relaxed">
                    <p className="font-semibold mb-0.5">
                      {report.lisibilite === 'illisible'
                        ? 'Document flou ou illisible'
                        : 'Lisibilité partielle sur certaines zones'}
                    </p>
                    <p>{report.avertissementLisibilite}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5">
                  <PlanViewer
                    imageUrl={selectedImage.previewUrl}
                    fileName={selectedImage.fileName}
                    report={report}
                  />
                </div>

                <div className="lg:col-span-7 space-y-6">
                  <WetRoomsPanel
                    cuisine={report.analysePiecesHumides.cuisine}
                    salleDeBain={report.analysePiecesHumides.salleDeBain}
                  />

                  <VerificationTable
                    report={report}
                    checkedIds={checkedIds}
                    onToggleChecked={handleToggleChecked}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        <MethodologySection />
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 no-print">
        <div className="max-w-[1400px] mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>VérifPlan · Assistant de vérification technique de plans d&apos;architecture</span>
          <span>Aucun jugement esthétique · Contrôle de cotes, étiquettes et cohérence</span>
        </div>
      </footer>
    </div>
  );
}
