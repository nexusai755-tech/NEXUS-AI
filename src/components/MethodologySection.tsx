export function MethodologySection() {
  return (
    <section id="methode" className="py-12 border-t border-slate-200 bg-white mt-12">
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="max-w-2xl mb-8">
          <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">
            Principes de vérification technique
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            VérifPlan intervient comme un regard technique neutre lors des phases d&apos;esquisse,
            d&apos;avant-projet ou de rendu universitaire. L&apos;outil n&apos;évalue jamais la qualité esthétique
            du projet et ne modifie pas votre conception.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4 border-t border-slate-100">
          <div>
            <p className="font-mono text-xs text-blue-700 font-medium mb-1.5">01. Cotation &amp; Surfaces</p>
            <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
              Contrôle mathématique des cotes
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Repérage des pièces non cotées, des erreurs d&apos;unité et des écarts entre dimensions linéaires
              lues et surfaces affichées, en particulier dans la cuisine et la salle de bain.
            </p>
          </div>

          <div>
            <p className="font-mono text-xs text-blue-700 font-medium mb-1.5">02. Légendes &amp; Cartouche</p>
            <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
              Complétude des informations
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Identification des données absentes indispensables à la lecture d&apos;un plan : épaisseur des parois,
              matériaux, orientation (Nord), hauteurs sous plafond et échelle.
            </p>
          </div>

          <div>
            <p className="font-mono text-xs text-blue-700 font-medium mb-1.5">03. Reprise manuelle</p>
            <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
              Points à contrôler sur DAO
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Liste de contrôle actionnable : largeurs de passage des couloirs, dimensions et débattements des
              portes, gaines d&apos;évacuation et correspondance entre plan et coupe.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
