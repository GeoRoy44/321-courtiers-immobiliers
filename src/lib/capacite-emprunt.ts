export const TAUX_EFFORT_MAX = 0.35;

export interface CapaciteEntree {
  revenus: number;
  credits: number;
  duree: number;
  taux: number;
  assurance: number;
  apport: number;
}

export interface CapaciteResultat {
  mensualiteMax: number;
  capital: number;
  budget: number;
  resteAVivre: number;
  tauxEffortCredits: number;
}

export function facteurMensualite(taux: number, assurance: number, duree: number): number {
  const n = duree * 12;
  const t = taux / 100 / 12;
  const base = t === 0 ? 1 / n : t / (1 - Math.pow(1 + t, -n));
  return base + assurance / 100 / 12;
}

export function calculerCapacite(e: CapaciteEntree): CapaciteResultat {
  const mensualiteMax = Math.max(0, e.revenus * TAUX_EFFORT_MAX - e.credits);
  const capital = mensualiteMax / facteurMensualite(e.taux, e.assurance, e.duree);
  return {
    mensualiteMax,
    capital,
    budget: capital + e.apport,
    resteAVivre: e.revenus - e.credits - mensualiteMax,
    tauxEffortCredits: e.credits / e.revenus,
  };
}

export function lireNombre(valeur: string): number | null {
  const texte = valeur.replace(/\s/g, '').replace(',', '.');
  if (texte === '') return null;
  const nombre = Number(texte);
  return Number.isFinite(nombre) ? nombre : null;
}
