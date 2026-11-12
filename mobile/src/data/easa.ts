// Référentiel EASA — Programme européen d'inspection au sol (SAFA)
// Sources : Règlement (UE) n° 965/2012, Annexe II, sous-partie ARO.RAMP ;
//           Règlement (CE) n° 2111/2005 (liste de sécurité aérienne de l'UE) ;
//           EASA Ramp Inspection Checklist (RIC) et guide d'inspection associé.
// Les codes d'items reprennent la numérotation déjà utilisée dans la base RAMP (A01…E01)
// afin que les inspections terrain soient directement exploitables par le back-office.
// Les références normatives sont données au niveau Annexe OACI / Convention de Chicago :
// l'inspecteur précise le paragraphe exact si nécessaire.

export const REFERENTIEL_VERSION = 'EASA RIC — référentiel embarqué v1 (2026-11)';

export type SectionId = 'A' | 'B' | 'C' | 'D' | 'E';
export type Categorie = '1' | '2' | '3' | 'G';
export type ClasseAction = '1' | '2' | '3a' | '3b' | '3c' | '3d';
export interface Item { code: string; label: string; en: string; ref: string; guide: string; section: SectionId }

export const SECTIONS: { id: SectionId; label: string; en: string }[] = [
  { id: 'A', label: 'Poste de pilotage', en: 'Flight deck' },
  { id: 'B', label: 'Sécurité / Cabine', en: 'Safety / Cabin' },
  { id: 'C', label: "État de l'aéronef", en: 'Aircraft condition' },
  { id: 'D', label: 'Soute / Fret', en: 'Cargo' },
  { id: 'E', label: 'Général', en: 'General' }
];

const A6 = 'OACI Annexe 6 Partie I';
const A8 = 'OACI Annexe 8';

export const ITEMS: Item[] = ([
  // --- A. Poste de pilotage ---
  { code: 'A01', label: 'État général', en: 'General condition', ref: A6, guide: 'Propreté, encombrement, état des sièges et des équipements du poste, objets non arrimés.' },
  { code: 'A02', label: 'Issue de secours', en: 'Emergency exit', ref: A8, guide: "Accessibilité et fonctionnement de l'issue du poste (fenêtre/trappe), corde ou moyen d'évacuation." },
  { code: 'A03', label: 'Équipements', en: 'Equipment', ref: A6, guide: 'Équipements requis pour le type d’exploitation (TAWS, ACAS, enregistreurs, ELT…), placards et inopérants signalés.' },
  { code: 'A04', label: 'Manuels', en: 'Manuals', ref: A6, guide: "Manuel d'exploitation / AFM à bord, à jour et accessibles à l'équipage." },
  { code: 'A05', label: 'Check-lists', en: 'Checklists', ref: A6, guide: 'Check-lists normales, anormales et d’urgence disponibles, à jour et adaptées au type.' },
  { code: 'A06', label: 'Cartes de radionavigation', en: 'Radio navigation / instrument charts', ref: A6, guide: 'Cartes en route, d’approche et d’aérodrome couvrant la route prévue et les dégagements, à jour.' },
  { code: 'A07', label: 'Liste minimale d’équipements (LME/MEL)', en: 'Minimum Equipment List', ref: A6, guide: 'MEL approuvée, à jour, applicable à l’aéronef ; reports appliqués conformément aux procédures.' },
  { code: 'A08', label: "Certificat d'immatriculation", en: 'Certificate of Registration', ref: 'Convention de Chicago art. 29 ; OACI Annexe 7', guide: 'Original (ou copie certifiée selon règles de l’État), cohérent avec les marques de l’aéronef.' },
  { code: 'A09', label: 'Certificat de niveau de bruit', en: 'Noise certificate', ref: 'OACI Annexe 16 Vol. I', guide: 'Document de certification acoustique à bord (si applicable).' },
  { code: 'A10', label: "CTA (AOC) ou équivalent", en: 'AOC or equivalent', ref: A6, guide: 'CTA et spécifications d’exploitation à bord, valides, couvrant le type et l’exploitation réalisée.' },
  { code: 'A11', label: 'Licence de station radio', en: 'Radio licence', ref: 'Convention de Chicago art. 29 et 30', guide: 'Licence de station radio de bord valide.' },
  { code: 'A12', label: 'Certificat de navigabilité', en: 'Certificate of Airworthiness', ref: 'Convention de Chicago art. 29 et 31 ; ' + A8, guide: 'CDN valide (et certificat d’examen de navigabilité le cas échéant), cohérent avec l’aéronef.' },
  { code: 'A13', label: 'Préparation du vol', en: 'Flight preparation', ref: A6, guide: 'Plan de vol exploitation, carburant, météo, NOTAM, performances décollage/atterrissage.' },
  { code: 'A14', label: 'Masse et centrage', en: 'Weight and balance calculation', ref: A6, guide: 'Devis de masse et centrage établi, signé, dans les limites, cohérent avec le chargement réel.' },
  { code: 'A15', label: 'Extincteurs portatifs', en: 'Hand fire extinguishers', ref: A6, guide: 'Présence, accessibilité, pression/indicateur, date d’inspection.' },
  { code: 'A16', label: 'Gilets de sauvetage / dispositifs de flottaison', en: 'Life jackets / flotation devices', ref: A6, guide: 'Gilets équipage de conduite présents, accessibles, en état et dans leur validité (si requis).' },
  { code: 'A17', label: 'Harnais', en: 'Harness', ref: A6, guide: 'Harnais / ceintures des sièges pilotes et observateur en bon état et fonctionnels.' },
  { code: 'A18', label: 'Équipement d’oxygène', en: 'Oxygen equipment', ref: A6, guide: 'Masques à pose rapide, pression oxygène équipage suffisante, test du masque.' },
  { code: 'A19', label: 'Lampe portative indépendante', en: 'Independent portable light', ref: A6, guide: 'Lampe(s) torche disponible(s) et fonctionnelle(s) pour chaque membre d’équipage de conduite.' },
  { code: 'A20', label: "Licences et composition de l'équipage", en: 'Flight crew licence / composition', ref: 'Convention de Chicago art. 29 et 32 ; OACI Annexe 1 ; ' + A6, guide: 'Licences, qualifications, certificats médicaux valides ; composition minimale de l’équipage respectée.' },
  { code: 'A21', label: 'Carnet de route / compte-rendu matériel', en: 'Journey log book / technical log', ref: 'Convention de Chicago art. 29 et 34 ; ' + A6, guide: 'Carnet de route ou équivalent renseigné et à jour.' },
  { code: 'A22', label: 'Approbation pour remise en service', en: 'Maintenance release', ref: A6 + ' ; ' + A8, guide: 'APRS / CRS valide pour le vol, visites d’entretien dans leur échéance.' },
  { code: 'A23', label: 'Notification et rectification des défauts', en: 'Defect notification and rectification', ref: A6 + ' ; ' + A8, guide: 'Défauts consignés, traités ou reportés selon MEL / procédures (y compris CRM technique).' },
  { code: 'A24', label: 'Visite pré-vol', en: 'Pre-flight inspection', ref: A6, guide: 'Visite pré-vol réalisée et attestée conformément aux procédures de l’exploitant.' },

  // --- B. Sécurité / Cabine ---
  { code: 'B01', label: 'État intérieur général', en: 'General internal condition', ref: A6, guide: 'État général de la cabine, moquettes, panneaux, coffres à bagages, galleys, toilettes.' },
  { code: 'B02', label: 'Poste PNC / zone de repos équipage', en: 'Cabin crew station / crew rest area', ref: A6, guide: 'Sièges PNC, harnais, interphone, équipements de poste ; zone de repos le cas échéant.' },
  { code: 'B03', label: 'Trousse de premiers secours / trousse médicale', en: 'First aid kit / emergency medical kit', ref: A6, guide: 'Nombre requis, scellés, dates de validité, accessibilité.' },
  { code: 'B04', label: 'Extincteurs portatifs', en: 'Hand fire extinguishers', ref: A6, guide: 'Nombre, emplacement, pression, scellés, signalisation.' },
  { code: 'B05', label: 'Gilets de sauvetage / dispositifs de flottaison', en: 'Life jackets / flotation devices', ref: A6, guide: 'Gilets passagers et bébés : présence sous chaque siège, état, validité.' },
  { code: 'B06', label: 'Ceintures et état des sièges', en: 'Seat belt and seat condition', ref: A6, guide: 'Ceintures présentes et fonctionnelles, sièges verrouillés, dossiers et tablettes en état.' },
  { code: 'B07', label: 'Issues de secours, éclairage et marquage, lampes', en: 'Emergency exits, lighting and marking, torches', ref: A6 + ' ; ' + A8, guide: 'Signalisation des issues, balisage lumineux au sol, éclairage de secours, lampes torches PNC.' },
  { code: 'B08', label: 'Toboggans / canots, ELT', en: 'Slides / life rafts, ELT', ref: A6, guide: 'Toboggans armables, indicateurs de pression, canots et ELT portatifs requis.' },
  { code: 'B09', label: 'Alimentation en oxygène (PNC et passagers)', en: 'Oxygen supply (cabin crew and passengers)', ref: A6, guide: 'Masques passagers, oxygène portatif PNC, bouteilles de premiers secours.' },
  { code: 'B10', label: 'Consignes de sécurité', en: 'Safety instructions', ref: A6, guide: 'Cartes de consignes à chaque siège, conformes au type et à la configuration.' },
  { code: 'B11', label: 'Personnel navigant commercial', en: 'Cabin crew members', ref: A6, guide: 'Nombre minimal de PNC, attestations de formation / qualification.' },
  { code: 'B12', label: 'Accès aux issues de secours', en: 'Access to emergency exits', ref: A6, guide: 'Passages dégagés, aucun bagage ni équipement obstruant les issues.' },
  { code: 'B13', label: 'Arrimage des bagages passagers', en: 'Stowage of passenger baggage', ref: A6, guide: 'Bagages cabine arrimés (coffres fermés, sous les sièges), pas de surcharge des compartiments.' },
  { code: 'B14', label: 'Capacité en sièges', en: 'Seating capacity', ref: A6 + ' ; ' + A8, guide: 'Nombre de passagers ≤ capacité certifiée / approuvée ; enfants en bas âge correctement installés.' },

  // --- C. État de l'aéronef ---
  { code: 'C01', label: 'État extérieur général', en: 'General external condition', ref: A8, guide: 'Fuselage, peinture, marques d’immatriculation, antennes, sondes, feux, panneaux.' },
  { code: 'C02', label: 'Portes et trappes', en: 'Doors and hatches', ref: A8, guide: 'État des portes, joints, trappes d’accès fermées et verrouillées.' },
  { code: 'C03', label: 'Gouvernes', en: 'Flight controls', ref: A8, guide: 'Gouvernes, becs, volets, déporteurs, statiques : dommages, jeux, fixations.' },
  { code: 'C04', label: 'Roues, pneus et freins', en: 'Wheels, tyres and brakes', ref: A8, guide: 'Usure, coupures, gonflage, témoins d’usure des freins, fuites hydrauliques.' },
  { code: 'C05', label: 'Train d’atterrissage, patins/flotteurs', en: 'Undercarriage, skids / floats', ref: A8, guide: 'Amortisseurs, contrefiches, corrosion, fuites, goupilles de sécurité retirées.' },
  { code: 'C06', label: 'Puits de train', en: 'Wheel well', ref: A8, guide: 'Propreté, fuites, câblages et tuyauteries, dommages.' },
  { code: 'C07', label: 'Groupe motopropulseur et mât', en: 'Powerplant and pylon', ref: A8, guide: 'Capots fermés et verrouillés, fuites, dommages entrée d’air / tuyère, mât réacteur.' },
  { code: 'C08', label: 'Aubes de soufflante', en: 'Fan blades', ref: A8, guide: 'Dommages, érosion, impacts, au-delà des limites du manuel d’entretien.' },
  { code: 'C09', label: 'Hélices, rotors (principal/arrière)', en: 'Propellers, rotors (main/tail)', ref: A8, guide: 'Impacts, criques, dégivrage, cônes, état des pales.' },
  { code: 'C10', label: 'Réparations apparentes', en: 'Obvious repairs', ref: A8, guide: 'Réparations visibles : conformes, documentées, non provisoires hors délai.' },
  { code: 'C11', label: 'Dommages apparents non réparés', en: 'Obvious unrepaired damage', ref: A8, guide: 'Bosses, criques, impacts de foudre/oiseau non évalués ou hors limites SRM.' },
  { code: 'C12', label: 'Fuites', en: 'Leakage', ref: A8, guide: 'Fuites carburant, huile, hydraulique, eaux usées : classification selon limites constructeur.' },

  // --- D. Soute / Fret ---
  { code: 'D01', label: 'État général de la soute', en: 'General condition of cargo compartment', ref: A6 + ' ; ' + A8, guide: 'Revêtements, filets, dispositifs de détection / extinction incendie, éclairage.' },
  { code: 'D02', label: 'Marchandises dangereuses', en: 'Dangerous goods', ref: 'OACI Annexe 18 ; Doc 9284 (Instructions techniques)', guide: 'NOTOC transmise au CDB, emballage, étiquetage, séparation et chargement conformes.' },
  { code: 'D03', label: 'Arrimage du fret à bord', en: 'Safe stowage of cargo on board', ref: A6, guide: 'Fret arrimé, limites de charge au plancher respectées, filets et sangles en place.' },

  // --- E. Général ---
  { code: 'E01', label: 'Général', en: 'General', ref: '', guide: 'Constats ne relevant d’aucun autre item (ex. sûreté de l’avitaillement, comportement observé).' }
] as Omit<Item, 'section'>[]).map((it) => ({ ...it, section: it.code[0] as SectionId }));

export const ITEM_BY_CODE: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.code, i]));

// Catégories de constats (définitions EASA)
export const CATEGORIES: { code: Categorie; label: string; desc: string; color: string }[] = [
  { code: '1', label: 'Cat 1', desc: 'Influence mineure sur la sécurité', color: '#ca8a04' },
  { code: '2', label: 'Cat 2', desc: 'Influence significative sur la sécurité', color: '#ea580c' },
  { code: '3', label: 'Cat 3', desc: 'Influence majeure sur la sécurité', color: '#dc2626' },
  { code: 'G', label: 'Cat G', desc: 'Remarque générale (pas un écart à une norme)', color: '#6b7280' }
];

// Classes d'actions (EASA)
export const ACTIONS: { code: ClasseAction; label: string; desc: string }[] = [
  { code: '1', label: 'Classe 1', desc: 'Information au commandant de bord' },
  { code: '2', label: 'Classe 2', desc: "Information écrite à l'autorité de surveillance et à l'exploitant (demande de preuves d'actions correctives)" },
  { code: '3a', label: 'Classe 3a', desc: "Restriction de l'exploitation en vol de l'aéronef" },
  { code: '3b', label: 'Classe 3b', desc: 'Actions correctives requises avant le vol' },
  { code: '3c', label: 'Classe 3c', desc: "Aéronef immobilisé par l'autorité d'inspection" },
  { code: '3d', label: 'Classe 3d', desc: "Interdiction d'exploitation immédiate (art. 6 Règl. (CE) 2111/2005)" }
];

// Règle EASA : la catégorie du constat détermine la classe d'action minimale.
// Cat 1 → classe 1 ; Cat 2 → classe 2 (en plus de la 1) ; Cat 3 → classe 2 + une classe 3 (a à d).
export function actionsAutorisees(categorie: Categorie | ''): ClasseAction[] {
  if (categorie === '1') return ['1'];
  if (categorie === '2') return ['2'];
  if (categorie === '3') return ['3a', '3b', '3c', '3d'];
  return [];
}

export function actionParDefaut(categorie: Categorie | ''): ClasseAction | '' {
  const m: Record<string, ClasseAction> = { '1': '1', '2': '2', '3': '3b' };
  return m[categorie] || '';
}

// Suggestions de libellés pour accélérer la saisie terrain.
// ⚠ Exemples NON officiels : à remplacer par la liste EASA des « constats prédéfinis »
// (Pre-described findings) diffusée aux autorités participantes.
export const SUGGESTIONS: Record<string, string[]> = {
  A04: ["Manuel d'exploitation non disponible à bord", "Manuel d'exploitation non à jour"],
  A07: ['MEL non à jour', 'Élément inopérant non reporté conformément à la MEL'],
  A10: ['Copie du CTA non conforme / non disponible', "Spécifications d'exploitation non disponibles à bord"],
  A12: ['Certificat de navigabilité expiré', "Certificat d'examen de navigabilité non disponible"],
  A14: ['Devis de masse et centrage non conforme au chargement réel', 'Devis de masse et centrage non signé'],
  A15: ['Extincteur à pression insuffisante', 'Date d’inspection de l’extincteur dépassée'],
  A20: ['Certificat médical expiré', 'Qualification de type non valide'],
  A22: ['APRS non signée', 'Visite d’entretien échue'],
  B03: ['Trousse de premiers secours périmée', 'Scellé de la trousse médicale rompu'],
  B05: ['Gilet de sauvetage manquant sous un siège', 'Gilets de sauvetage périmés'],
  B06: ['Ceinture de sécurité défectueuse', 'Siège non verrouillé'],
  B07: ['Balisage lumineux au sol défectueux', 'Signalisation issue de secours manquante'],
  B10: ['Cartes de consignes non conformes à la configuration'],
  B12: ['Accès à une issue de secours obstrué'],
  C04: ['Pneu usé au-delà des limites', 'Témoin d’usure de frein hors tolérance'],
  C11: ['Dommage non évalué sur le fuselage'],
  C12: ['Fuite hydraulique hors limites', 'Fuite d’huile moteur'],
  D02: ['NOTOC non transmise au commandant de bord', 'Marchandise dangereuse mal étiquetée'],
  D03: ['Fret non arrimé']
};
