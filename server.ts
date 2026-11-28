import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type { VerificationReport } from './src/types/verification.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY manquante dans la configuration serveur.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const verificationItemSchema = {
  type: Type.OBJECT,
  properties: {
    id: {
      type: Type.STRING,
      description: 'Identifiant court unique (ex: DIM-01, INF-01, VER-01).',
    },
    zone: {
      type: Type.STRING,
      description: 'Pièce ou zone exacte concernée sur le plan (ex: Cuisine, Salle de bain, Séjour, Façade Nord, Cartouche).',
    },
    element: {
      type: Type.STRING,
      description: 'Titre concis du point relevé.',
    },
    constat: {
      type: Type.STRING,
      description: 'Description factuelle et précise de ce qui manque, est incomplet, incohérent ou illisible.',
    },
    actionRequise: {
      type: Type.STRING,
      description: 'Vérification manuelle ou correction documentaire précise à effectuer par l’utilisateur.',
    },
    priorite: {
      type: Type.STRING,
      enum: ['critique', 'important', 'a_confirmer'],
      description: 'Niveau d’attention : critique (blocage ou contradiction), important (information manquante clé), a_confirmer (vérification de terrain ou de dessin).',
    },
  },
  required: ['id', 'zone', 'element', 'constat', 'actionRequise', 'priorite'],
};

const roomAuditSchema = {
  type: Type.OBJECT,
  properties: {
    presenteSurPlan: {
      type: Type.BOOLEAN,
      description: 'Vrai si cette pièce est visible et identifiée sur le document.',
    },
    dimensionsRelevees: {
      type: Type.STRING,
      description: 'Cotes linéaires exactement lues sur l’image (ou "Aucune cote lisible" / "Non applicable sur une coupe").',
    },
    surfaceIndiquee: {
      type: Type.STRING,
      description: 'Surface exacte inscrite sur le plan avec son unité (ou "Non indiquée").',
    },
    statut: {
      type: Type.STRING,
      enum: ['coherent', 'incomplet', 'incoherence_detectee', 'illisible', 'non_identifiee'],
    },
    observation: {
      type: Type.STRING,
      description: 'Analyse factuelle exacte des dimensions, de l’unité, des appareils sanitaires/équipements et des manques constatés.',
    },
  },
  required: ['presenteSurPlan', 'dimensionsRelevees', 'surfaceIndiquee', 'statut', 'observation'],
};

const reportResponseSchema = {
  type: Type.OBJECT,
  properties: {
    typePlanDetecte: {
      type: Type.STRING,
      description: 'Type de dessin identifié : Plan d’étage, Coupe, Plan de masse, Façade, ou Indéterminé.',
    },
    lisibilite: {
      type: Type.STRING,
      enum: ['lisible', 'partiellement_illisible', 'illisible'],
    },
    avertissementLisibilite: {
      type: Type.STRING,
      description: 'Si l’image est floue, trop compressée, coupée ou illisible, décrire exactement quelles zones ne peuvent pas être lues sans rien inventer. Chaîne vide si tout est lisible.',
    },
    resumeFactuel: {
      type: Type.STRING,
      description: 'Synthèse neutre et factuelle en 2 phrases maximum de ce qui figure sur le plan (aucun jugement esthétique).',
    },
    echelleDetectee: {
      type: Type.STRING,
      description: 'Échelle écrite ou graphique lue sur le plan, sinon "Non indiquée".',
    },
    orientationDetectee: {
      type: Type.STRING,
      description: 'Indication du Nord ou de l’orientation lue sur le plan, sinon "Absente".',
    },
    analysePiecesHumides: {
      type: Type.OBJECT,
      properties: {
        cuisine: roomAuditSchema,
        salleDeBain: roomAuditSchema,
      },
      required: ['cuisine', 'salleDeBain'],
    },
    dimensionsManquantesOuIncoherentes: {
      type: Type.ARRAY,
      items: verificationItemSchema,
      description: 'Section 1 : pièces sans cotes, contradictions entre cotes linéaires et surfaces affichées, erreurs d’unités.',
    },
    informationsManquantes: {
      type: Type.ARRAY,
      items: verificationItemSchema,
      description: 'Section 2 : éléments sans étiquette claire (épaisseur des murs, matériaux, orientation, hauteur sous plafond, échelle, noms de locaux).',
    },
    pointsAVerifier: {
      type: Type.ARRAY,
      items: verificationItemSchema,
      description: 'Section 3 : vérifications manuelles nécessaires (largeur des couloirs, dimensions et débattements des portes, évacuations/plomberie, cohérence plan/coupe).',
    },
  },
  required: [
    'typePlanDetecte',
    'lisibilite',
    'avertissementLisibilite',
    'resumeFactuel',
    'echelleDetectee',
    'orientationDetectee',
    'analysePiecesHumides',
    'dimensionsManquantesOuIncoherentes',
    'informationsManquantes',
    'pointsAVerifier',
  ],
};

const SYSTEM_INSTRUCTION = `Tu es un assistant de vérification technique de plans d'architecture destiné aux étudiants en architecture et aux jeunes architectes.

RÈGLES STRICTES DE POSTURE :
1. Tu n'es PAS un concepteur. Tu ne juges JAMAIS si le projet est beau, réussi, fonctionnel ou mauvais sur le plan architectural.
2. Tu ne proposes JAMAIS de redessiner le plan, de déplacer des pièces ou de générer de nouveaux plans.
3. Tu signales UNIQUEMENT les éléments qui semblent manquer, être incomplets, imprécis ou contradictoires sur le document fourni.
4. Rédige intégralement en français, sur un ton professionnel, objectif, précis et utile.
5. Si l'image (ou une zone de l'image) est floue, pixelisée, coupée ou illisible, dis-le CLAIREMENT dans "avertissementLisibilite" et dans les constats concernés au lieu d'inventer des cotes, des noms de pièces ou des chiffres. Si l'image n'est pas un plan d'architecture, signale-le clairement dans "lisibilite" ("illisible") et dans "avertissementLisibilite".

MÉTHODE D'INSPECTION OBLIGATOIRE :
- Vérifie les calculs mathématiques entre cotes linéaires et surfaces affichées (ex. si une pièce indique 4.20m x 3.40m = 14.28 m² mais affiche 36.40 m², signale la contradiction exacte ; si une unité est erronée comme m³ au lieu de m², signale-le).
- Analyse attentivement la CUISINE et la SALLE DE BAIN (dans "analysePiecesHumides" ET dans les 3 sections) pour relever leurs cotes exactes, surfaces, présence ou absence d'évacuations/gaines techniques, et largeurs de passage.
- Pour chaque point, précise impérativement la pièce ou la zone exacte concernée sur le plan.
- Classe rigoureusement tous les constats dans les trois sections :
  1) dimensionsManquantesOuIncoherentes (préfixe ID: DIM-01, DIM-02...)
  2) informationsManquantes (préfixe ID: INF-01, INF-02...)
  3) pointsAVerifier (préfixe ID: VER-01, VER-02...)`;

const app = express();
app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.post('/api/analyze-plan', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType, planTypeHint, notes } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      planTypeHint?: string;
      notes?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Aucune image fournie pour l’analyse.' });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const resolvedMimeType = allowedMimeTypes.includes(mimeType || '')
      ? (mimeType as string)
      : 'image/jpeg';

    const hintLabelMap: Record<string, string> = {
      automatique: 'Type non précisé par l’utilisateur (à identifier sur le document)',
      plan_etage: 'Plan d’étage indiqué par l’utilisateur',
      coupe: 'Coupe architecturale indiquée par l’utilisateur',
      plan_masse: 'Plan de masse indiqué par l’utilisateur',
    };

    const hintText = hintLabelMap[planTypeHint || 'automatique'] || hintLabelMap.automatique;
    const notesText = notes && notes.trim()
      ? `\nPrécision complémentaire de l’utilisateur : ${notes.trim().slice(0, 500)}`
      : '';

    const promptText = `Analyse ce document d'architecture (${hintText}).${notesText}

Effectue une vérification technique méthodique et complète en respectant les 3 sections demandées :
1. Dimensions manquantes ou incohérentes (incluant le contrôle des calculs de surface vs cotes affichées et l'examen exact de la cuisine et de la salle de bain).
2. Informations manquantes (épaisseur des murs, matériaux, orientation/Nord, hauteur sous plafond, échelle, légendes ou étiquettes manquantes).
3. Points à vérifier par l'utilisateur (largeur des couloirs, dimensions et sens des portes, présence d'évacuations/gaines, cohérence plan/coupe).

Ne devine aucune valeur illisible : indique explicitement si une cote ou étiquette est floue ou absente.`;

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: resolvedMimeType,
              data: cleanBase64,
            },
          },
          {
            text: promptText,
          },
        ],
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: reportResponseSchema,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MEDIUM,
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Le service d’analyse n’a renvoyé aucune donnée.' });
      return;
    }

    const report = JSON.parse(rawText) as VerificationReport;
    res.json({ report });
  } catch (err: unknown) {
    console.error('Erreur lors de l’analyse du plan:', err);
    const message = err instanceof Error ? err.message : 'Erreur interne lors de l’analyse.';
    const status = message.includes('GEMINI_API_KEY') ? 500 : 502;
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*splat', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VérifPlan server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Impossible de démarrer le serveur:', err);
  process.exit(1);
});
