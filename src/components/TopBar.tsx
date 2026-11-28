interface TopBarProps {
  hasReport: boolean;
  onResetWorkspace: () => void;
  onTriggerUpload: () => void;
}

export function TopBar({ hasReport, onResetWorkspace, onTriggerUpload }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1400px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#import-plan"
          onClick={(e) => {
            if (hasReport) {
              e.preventDefault();
              onResetWorkspace();
            }
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm"
        >
          VérifPlan
        </a>

        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#import-plan"
            onClick={(e) => {
              if (hasReport) {
                e.preventDefault();
                onResetWorkspace();
              }
            }}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Import du plan
          </a>
          <a
            href="#tableau-verification"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Tableau de vérification
          </a>
          <a
            href="#pieces-humides"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Cuisine &amp; Salle de bain
          </a>
          <a
            href="#methode"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Méthode
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={hasReport ? onResetWorkspace : onTriggerUpload}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 active:bg-blue-900 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 cursor-pointer"
          >
            {hasReport ? 'Nouveau plan' : 'Importer un plan'}
          </button>
        </div>
      </div>
    </header>
  );
}
