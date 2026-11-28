import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Download,
  HelpCircle,
  Printer,
  Search,
} from 'lucide-react';
import type {
  VerificationItem,
  VerificationPriority,
  VerificationReport,
} from '../types/verification';

interface VerificationTableProps {
  report: VerificationReport;
  checkedIds: Record<string, boolean>;
  onToggleChecked: (id: string) => void;
}

type SectionFilter = 'toutes' | 'dimensions' | 'informations' | 'verifier';

interface SectionDefinition {
  key: Exclude<SectionFilter, 'toutes'>;
  numberLabel: string;
  title: string;
  subtitle: string;
  items: VerificationItem[];
}

const PRIORITY_META: Record<
  VerificationPriority,
  { label: string; textClass: string; Icon: typeof AlertCircle }
> = {
  critique: {
    label: 'Critique',
    textClass: 'text-red-700',
    Icon: AlertCircle,
  },
  important: {
    label: 'Important',
    textClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  a_confirmer: {
    label: 'À confirmer',
    textClass: 'text-slate-700',
    Icon: HelpCircle,
  },
};

function buildMarkdownReport(report: VerificationReport, checkedIds: Record<string, boolean>): string {
  const formatRows = (items: VerificationItem[]) =>
    items
      .map(
        (item) =>
          `| ${checkedIds[item.id] ? '[x]' : '[ ]'} | ${item.id} | ${item.zone.replace(/\|/g, '/')} | **${item.element.replace(/\|/g, '/')}** — ${item.constat.replace(/\|/g, '/')} | ${item.actionRequise.replace(/\|/g, '/')} | ${PRIORITY_META[item.priorite]?.label || item.priorite} |`
      )
      .join('\n');

  const header = '| État | Réf. | Pièce / Zone | Constat | Vérification requise | Niveau |\n| --- | --- | --- | --- | --- | --- |';

  return `# Rapport de vérification technique — ${report.typePlanDetecte}

- **Lisibilité** : ${report.lisibilite}
- **Échelle détectée** : ${report.echelleDetectee}
- **Orientation détectée** : ${report.orientationDetectee}
- **Cuisine** : ${report.analysePiecesHumides.cuisine.dimensionsRelevees} (${report.analysePiecesHumides.cuisine.surfaceIndiquee}) — ${report.analysePiecesHumides.cuisine.observation}
- **Salle de bain** : ${report.analysePiecesHumides.salleDeBain.dimensionsRelevees} (${report.analysePiecesHumides.salleDeBain.surfaceIndiquee}) — ${report.analysePiecesHumides.salleDeBain.observation}

## 1. Dimensions manquantes ou incohérentes
${header}
${formatRows(report.dimensionsManquantesOuIncoherentes)}

## 2. Informations manquantes
${header}
${formatRows(report.informationsManquantes)}

## 3. Points à vérifier par l'utilisateur
${header}
${formatRows(report.pointsAVerifier)}
`;
}

function downloadCsv(report: VerificationReport, checkedIds: Record<string, boolean>) {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows: string[] = [
    ['Section', 'Vérifié', 'Réf.', 'Pièce / Zone', 'Élément', 'Constat', 'Vérification requise', 'Niveau']
      .map(escape)
      .join(';'),
  ];

  const appendSection = (sectionName: string, items: VerificationItem[]) => {
    for (const item of items) {
      rows.push(
        [
          sectionName,
          checkedIds[item.id] ? 'Oui' : 'Non',
          item.id,
          item.zone,
          item.element,
          item.constat,
          item.actionRequise,
          PRIORITY_META[item.priorite]?.label || item.priorite,
        ]
          .map(escape)
          .join(';')
      );
    }
  };

  appendSection('1. Dimensions manquantes ou incohérentes', report.dimensionsManquantesOuIncoherentes);
  appendSection('2. Informations manquantes', report.informationsManquantes);
  appendSection("3. Points à vérifier par l'utilisateur", report.pointsAVerifier);

  const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'verification-plan-architecture.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function VerificationTable({
  report,
  checkedIds,
  onToggleChecked,
}: VerificationTableProps) {
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('toutes');
  const [searchQuery, setSearchQuery] = useState('');
  const [hideChecked, setHideChecked] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  const sections: SectionDefinition[] = useMemo(
    () => [
      {
        key: 'dimensions',
        numberLabel: '1.',
        title: 'Dimensions manquantes ou incohérentes',
        subtitle: 'Pièces sans cotes linéaires, surfaces contradictoires et erreurs d’unités.',
        items: report.dimensionsManquantesOuIncoherentes,
      },
      {
        key: 'informations',
        numberLabel: '2.',
        title: 'Informations manquantes',
        subtitle: 'Épaisseur des murs, matériaux, orientation (Nord), hauteurs sous plafond et étiquettes.',
        items: report.informationsManquantes,
      },
      {
        key: 'verifier',
        numberLabel: '3.',
        title: "Points à vérifier par l'utilisateur",
        subtitle: 'Largeur des couloirs, dimensions des portes, évacuations et cohérence plan / coupe.',
        items: report.pointsAVerifier,
      },
    ],
    [report]
  );

  const totalItems =
    report.dimensionsManquantesOuIncoherentes.length +
    report.informationsManquantes.length +
    report.pointsAVerifier.length;

  const checkedCount = useMemo(() => {
    const allIds = [
      ...report.dimensionsManquantesOuIncoherentes,
      ...report.informationsManquantes,
      ...report.pointsAVerifier,
    ].map((i) => i.id);
    return allIds.filter((id) => Boolean(checkedIds[id])).length;
  }, [report, checkedIds]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleSections = useMemo(() => {
    return sections
      .filter((s) => sectionFilter === 'toutes' || sectionFilter === s.key)
      .map((s) => {
        const filtered = s.items.filter((item) => {
          if (hideChecked && checkedIds[item.id]) return false;
          if (!normalizedQuery) return true;
          return (
            item.zone.toLowerCase().includes(normalizedQuery) ||
            item.element.toLowerCase().includes(normalizedQuery) ||
            item.constat.toLowerCase().includes(normalizedQuery) ||
            item.actionRequise.toLowerCase().includes(normalizedQuery) ||
            item.id.toLowerCase().includes(normalizedQuery)
          );
        });
        return { ...s, filteredItems: filtered };
      });
  }, [sections, sectionFilter, hideChecked, checkedIds, normalizedQuery]);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownReport(report, checkedIds));
      setCopiedMarkdown(true);
      setTimeout(() => setCopiedMarkdown(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section id="tableau-verification" className="space-y-4">
      {/* Toolbar: Section filter, search, export */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-display font-semibold text-slate-900">
              Tableau de vérification
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-xs text-slate-600">
              {checkedCount} / {totalItems} points contrôlés
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedMarkdown ? (
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {copiedMarkdown ? 'Copié' : 'Copier Markdown'}
            </button>
            <button
              type="button"
              onClick={() => downloadCsv(report, checkedIds)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Exporter CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Imprimer
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setSectionFilter('toutes')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sectionFilter === 'toutes'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Toutes ({totalItems})
            </button>
            <button
              type="button"
              onClick={() => setSectionFilter('dimensions')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sectionFilter === 'dimensions'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1. Dimensions ({report.dimensionsManquantesOuIncoherentes.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionFilter('informations')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sectionFilter === 'informations'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2. Informations ({report.informationsManquantes.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionFilter('verifier')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sectionFilter === 'verifier'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3. À vérifier ({report.pointsAVerifier.length})
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-56">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une pièce..."
                aria-label="Filtrer les points de vérification par pièce ou mot-clé"
                className="w-full pl-8 pr-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-200 rounded-md placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap shrink-0 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hideChecked}
                onChange={(e) => setHideChecked(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              Masquer cochés
            </label>
          </div>
        </div>
      </div>

      {/* Three structured table sections */}
      <div className="space-y-6">
        {visibleSections.map((section) => (
          <div
            key={section.key}
            className="bg-white border border-slate-200 rounded-lg overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {section.numberLabel} {section.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{section.subtitle}</p>
              </div>
              <span className="font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap shrink-0">
                {section.filteredItems.length} point{section.filteredItems.length > 1 ? 's' : ''}
              </span>
            </div>

            {section.filteredItems.length === 0 ? (
              <div className="px-5 py-6 text-sm text-slate-500">
                {section.items.length === 0
                  ? 'Aucun manque ou incohérence détecté dans cette section.'
                  : 'Aucun élément ne correspond aux filtres actuels.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-white">
                      <th scope="col" className="py-2.5 pl-4 pr-2 w-10">
                        <span className="sr-only">Vérifié</span>
                      </th>
                      <th scope="col" className="py-2.5 px-2 w-20 whitespace-nowrap">
                        Réf.
                      </th>
                      <th scope="col" className="py-2.5 px-3 w-36">
                        Pièce / Zone
                      </th>
                      <th scope="col" className="py-2.5 px-3">
                        Constat et vérification requise
                      </th>
                      <th scope="col" className="py-2.5 pl-3 pr-4 w-28 whitespace-nowrap">
                        Niveau
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {section.filteredItems.map((item) => {
                      const isChecked = Boolean(checkedIds[item.id]);
                      const priorityInfo = PRIORITY_META[item.priorite] || PRIORITY_META.important;
                      const PriorityIcon = priorityInfo.Icon;

                      return (
                        <tr
                          key={item.id}
                          className={`transition-colors hover:bg-slate-50/80 ${
                            isChecked ? 'bg-slate-50/50 opacity-60' : 'bg-white'
                          }`}
                        >
                          <td className="py-3 pl-4 pr-2 align-top">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => onToggleChecked(item.id)}
                              aria-label={`Marquer ${item.id} (${item.zone}) comme vérifié`}
                              className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-2 align-top font-mono tabular-nums text-xs font-medium text-slate-500 whitespace-nowrap">
                            {item.id}
                          </td>
                          <td className="py-3 px-3 align-top font-medium text-slate-900">
                            {item.zone}
                          </td>
                          <td className="py-3 px-3 align-top space-y-1">
                            <p
                              className={`font-medium text-slate-900 ${
                                isChecked ? 'line-through' : ''
                              }`}
                            >
                              {item.element}
                            </p>
                            <p className="text-slate-600 text-xs leading-relaxed">
                              {item.constat}
                            </p>
                            <p className="text-slate-800 text-xs leading-relaxed">
                              <span className="font-medium text-blue-800">À faire :</span>{' '}
                              {item.actionRequise}
                            </p>
                          </td>
                          <td className="py-3 pl-3 pr-4 align-top whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-medium ${priorityInfo.textClass}`}
                            >
                              <PriorityIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              {priorityInfo.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
