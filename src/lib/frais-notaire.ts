import { notaryRules } from '../data/frais-notaire';

export type PropertyType = 'ancien' | 'neuf';
export type DepartmentRate = '5' | '4.5';
export type NotaryStatus = 'invalid' | 'ok';

export interface NotaryInput {
  price: number;
  type: PropertyType;
  department: DepartmentRate;
  firstTimeBuyer: boolean;
  furniture: number;
  disbursements: number;
}

export interface NotaryLine { label: string; value: string }
export interface NotaryOutcome { status: NotaryStatus; headline: string; warnings: string[]; lines: NotaryLine[] }

const pct = (value: number): string => `${value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
const eur = (value: number): string => `${Math.round(value).toLocaleString('fr-FR')} €`;
const clean = (value: number): number => (Number.isFinite(value) && value > 0 ? value : 0);

export function registrationRate(type: PropertyType, departmental: number): number {
  if (type === 'neuf') {
    return notaryRules.reducedDepartmental * (1 + notaryRules.stateLevyReduced / 100);
  }
  return departmental * (1 + notaryRules.stateLevyStandard / 100) + notaryRules.communal;
}

export function emoluments(price: number): number {
  let previous = 0;
  let total = 0;
  for (const bracket of notaryRules.brackets) {
    if (price > previous) {
      total += ((Math.min(price, bracket.upTo) - previous) * bracket.rate) / 100;
    }
    previous = bracket.upTo;
  }
  return total;
}

export function evaluateNotaryFees(input: NotaryInput, expired: boolean): NotaryOutcome {
  const valid = Number.isFinite(input.price) && input.price > 0 && input.price <= 100000000;
  if (!valid) {
    return { status: 'invalid', headline: 'Renseignez le prix du bien pour estimer vos frais de notaire.', warnings: [], lines: [] };
  }

  const price = input.price;
  const requestedDepartmental = input.department === '5' ? notaryRules.departmentalRaised : notaryRules.departmentalStandard;
  const departmental = input.type === 'ancien' && input.firstTimeBuyer ? notaryRules.departmentalStandard : requestedDepartmental;
  const furnitureCap = (price * notaryRules.furnitureCap) / 100;
  const furniture = Math.min(clean(input.furniture), furnitureCap);
  const basis = price - furniture;
  const rate = registrationRate(input.type, departmental);
  const duties = (basis * rate) / 100;
  const feesExclTax = emoluments(price);
  const vat = (feesExclTax * notaryRules.vat) / 100;
  const security = Math.max((price * notaryRules.securityContribution) / 100, notaryRules.securityMinimum);
  const disbursements = clean(input.disbursements);
  const total = duties + feesExclTax + vat + security + disbursements;
  const share = (total / price) * 100;

  const warnings: string[] = [];
  if (expired) warnings.push('Le régime de taux affiché était prévu jusqu’au 31 mars 2028 : vérifiez les taux en vigueur avant de vous fier à ce calcul.');
  if (clean(input.furniture) > furnitureCap) warnings.push(`Le mobilier est plafonné à ${notaryRules.furnitureCap} % du prix dans ce calcul, comme le tolère l’administration fiscale.`);
  if (input.type === 'neuf') warnings.push('Le taux réduit suppose un bien neuf acheté à un professionnel soumis à la TVA : demandez-le au notaire.');
  if (disbursements === 0) warnings.push('Le calcul exclut les débours et les émoluments de formalités : demandez un devis détaillé au notaire.');

  const lines: NotaryLine[] = [
    { label: `Droits d’enregistrement (${pct(rate)})`, value: eur(duties) },
    { label: 'Émoluments du notaire hors taxes', value: eur(feesExclTax) },
    { label: `TVA sur les émoluments (${notaryRules.vat} %)`, value: eur(vat) },
    { label: `Contribution de sécurité immobilière (${pct(notaryRules.securityContribution)})`, value: eur(security) },
  ];
  if (disbursements > 0) lines.push({ label: 'Débours et formalités saisis', value: eur(disbursements) });
  lines.push({ label: 'Total des frais estimés', value: `${eur(total)} (${pct(share)} du prix)` });
  lines.push({ label: 'Budget total, prix et frais', value: eur(price + total) });

  if (input.type === 'ancien' && input.department === '5') {
    const surcharge = (basis * (notaryRules.departmentalRaised - notaryRules.departmentalStandard) * (1 + notaryRules.stateLevyStandard / 100)) / 100;
    lines.push(input.firstTimeBuyer
      ? { label: 'Économie liée au statut de primo-accédant', value: eur(surcharge) }
      : { label: 'Dont surcoût de la hausse du taux départemental', value: eur(surcharge) });
  }

  return {
    status: 'ok',
    headline: `Frais de notaire estimés : ${eur(total)}, soit ${pct(share)} du prix.`,
    warnings,
    lines,
  };
}
