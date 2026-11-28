export type PlanDocumentType =
  | 'automatique'
  | 'plan_etage'
  | 'coupe'
  | 'plan_masse';

export type LegibilityStatus =
  | 'lisible'
  | 'partiellement_illisible'
  | 'illisible';

export type VerificationPriority =
  | 'critique'
  | 'important'
  | 'a_confirmer';

export interface VerificationItem {
  id: string;
  zone: string;
  element: string;
  constat: string;
  actionRequise: string;
  priorite: VerificationPriority;
}

export interface RoomDimensionAudit {
  presenteSurPlan: boolean;
  dimensionsRelevees: string;
  surfaceIndiquee: string;
  statut: 'coherent' | 'incomplet' | 'incoherence_detectee' | 'illisible' | 'non_identifiee';
  observation: string;
}

export interface VerificationReport {
  typePlanDetecte: string;
  lisibilite: LegibilityStatus;
  avertissementLisibilite: string;
  resumeFactuel: string;
  echelleDetectee: string;
  orientationDetectee: string;
  analysePiecesHumides: {
    cuisine: RoomDimensionAudit;
    salleDeBain: RoomDimensionAudit;
  };
  dimensionsManquantesOuIncoherentes: VerificationItem[];
  informationsManquantes: VerificationItem[];
  pointsAVerifier: VerificationItem[];
}
