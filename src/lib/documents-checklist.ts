export type Profile = 'cdi' | 'cdd' | 'independant' | 'retraite';
export type Project = 'ancien' | 'neuf' | 'construction' | 'locatif';

export interface ChecklistItem {
  id: string;
  label: string;
  hint?: string;
}

export interface ChecklistGroup {
  id: string;
  title: string;
  items: ChecklistItem[];
}

const identity: ChecklistGroup = {
  id: 'identite',
  title: 'Identité et situation',
  items: [
    { id: 'id-identite', label: 'Pièce d’identité en cours de validité' },
    { id: 'id-domicile', label: 'Justificatif de domicile de moins de 3 mois', hint: 'Hébergé à titre gratuit : attestation d’hébergement et justificatif de domicile de l’hébergeant.' },
    { id: 'id-famille', label: 'Justificatif de situation familiale', hint: 'Livret de famille, certificat de PACS ou de mariage, jugement de divorce selon votre cas.' },
  ],
};

const incomeCommon: ChecklistItem = {
  id: 'rev-avis',
  label: 'Avis d’imposition',
  hint: 'De un à trois selon le prêteur : rassemblez les trois derniers.',
};

const incomeByProfile: Record<Profile, ChecklistItem[]> = {
  cdi: [
    { id: 'rev-bulletins', label: 'Trois derniers bulletins de salaire' },
    { id: 'rev-contrat', label: 'Contrat de travail ou attestation de l’employeur', hint: 'Date d’embauche et fin de la période d’essai si besoin.' },
    { id: 'rev-decembre', label: 'Bulletin de décembre de l’an dernier', hint: 'Demandé par certains courtiers pour le cumul annuel.' },
  ],
  cdd: [
    { id: 'rev-bulletins', label: 'Trois derniers bulletins de salaire' },
    { id: 'rev-contrats', label: 'Contrats de travail et bulletins sur deux à trois ans', hint: 'Conseillé par des guides spécialisés pour montrer la continuité d’activité.' },
    { id: 'rev-france-travail', label: 'Relevés France Travail', hint: 'Le cas échéant.' },
  ],
  independant: [
    { id: 'rev-bilans', label: 'Deux ou trois derniers bilans et liasses fiscales', hint: 'Ou déclarations URSSAF, déclaration 2035 en profession libérale, déclarations de chiffre d’affaires en micro-entreprise.' },
    { id: 'rev-kbis', label: 'Extrait Kbis de moins de 3 mois' },
    { id: 'rev-statuts', label: 'Statuts de la société', hint: 'Si vous dirigez une société.' },
    { id: 'rev-comptable', label: 'Situation intermédiaire de l’expert-comptable', hint: 'Si le dernier exercice clôturé date de plusieurs mois.' },
  ],
  retraite: [
    { id: 'rev-pensions', label: 'Trois derniers relevés de pension' },
  ],
};

const accounts: ChecklistGroup = {
  id: 'comptes',
  title: 'Comptes, épargne et crédits',
  items: [
    { id: 'cpt-releves', label: 'Trois derniers relevés de tous vos comptes', hint: 'Compte joint compris, compte professionnel si vous êtes gérant.' },
    { id: 'cpt-credits', label: 'Contrats et tableaux d’amortissement de vos crédits en cours' },
    { id: 'cpt-apport', label: 'Relevés d’épargne et justificatifs d’apport', hint: 'Livrets, PEL ou CEL, assurance-vie, PEA, compte-titres, attestation de donation ou de prêt familial.' },
  ],
};

const projectItems: Record<Project, ChecklistItem[]> = {
  ancien: [
    { id: 'prj-compromis', label: 'Promesse ou compromis de vente' },
    { id: 'prj-devis', label: 'Devis de travaux', hint: 'Si vous les financez.' },
    { id: 'prj-diagnostics', label: 'Diagnostics du bien, dont le DPE' },
  ],
  neuf: [
    { id: 'prj-reservation', label: 'Contrat de réservation' },
    { id: 'prj-notice', label: 'Notice, plan et descriptif technique' },
    { id: 'prj-calendrier', label: 'Calendrier de paiement du promoteur' },
  ],
  construction: [
    { id: 'prj-terrain', label: 'Promesse de vente ou titre de propriété du terrain' },
    { id: 'prj-devis-plans', label: 'Devis et plans' },
    { id: 'prj-contrat-construction', label: 'Contrat de construction' },
    { id: 'prj-permis', label: 'Permis de construire' },
  ],
  locatif: [
    { id: 'prj-compromis', label: 'Compromis de vente ou contrat de réservation du bien' },
    { id: 'prj-2044', label: 'Déclarations 2044', hint: 'Si vous avez déjà des revenus fonciers.' },
    { id: 'prj-loyers', label: 'Bail ou justificatif des loyers prévus', hint: 'Estimation d’agence ou bail prévisionnel.' },
    { id: 'prj-sci', label: 'Statuts et Kbis', hint: 'Si vous empruntez via une SCI.' },
  ],
};

export function buildChecklist(profile: Profile, project: Project): ChecklistGroup[] {
  return [
    identity,
    { id: 'revenus', title: 'Revenus', items: [...incomeByProfile[profile], incomeCommon] },
    accounts,
    { id: 'projet', title: 'Votre projet', items: projectItems[project] },
  ];
}
