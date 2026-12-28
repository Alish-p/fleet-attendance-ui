const normalize = (value) => String(value || '').trim().toLowerCase();

const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

export const computeSlabLineClient = (line) => {
  const monthlyDays = Number(line.monthlyDays) || 30;
  const billableDays =
    line.billableDays === null || line.billableDays === undefined
      ? monthlyDays
      : Number(line.billableDays);
  const billingBasis = line.billingBasis === 'prorata' ? 'prorata' : 'full';
  const monthlyKm = Number(line.monthlyKm) || 0;
  const baseRate = round2(line.baseRate);
  const extraKmRate = Number(line.extraKmRate) || 0;
  const extraHourRate = Number(line.extraHourRate) || 0;
  const actualKm = round2(line.actualKm || 0);
  const extraHours = round2(line.extraHours || 0);
  const penaltyAmount = round2(line.penaltyAmount || 0);

  const effectiveBaseRate =
    billingBasis === 'prorata'
      ? round2((baseRate * Math.max(0, billableDays)) / monthlyDays)
      : baseRate;

  const effectiveMonthlyKm =
    billingBasis === 'prorata'
      ? round2((monthlyKm * Math.max(0, billableDays)) / monthlyDays)
      : monthlyKm;

  const extraKm = Math.max(0, round2(actualKm - effectiveMonthlyKm));
  const extraKmAmount = round2(extraKm * extraKmRate);
  const extraHourAmount = round2(extraHours * extraHourRate);
  const lineTotal = round2(
    Math.max(0, effectiveBaseRate + extraKmAmount + extraHourAmount - penaltyAmount)
  );

  return {
    effectiveBaseRate,
    effectiveMonthlyKm,
    extraKm,
    extraKmAmount,
    extraHourAmount,
    lineTotal,
  };
};

export const selectBestSlabClient = ({
  slabs = [],
  vehicleType = '',
  shiftHours = 0,
  actualKm = 0,
  extraHours = 0,
  billableDays = null,
  billingBasis = 'full',
}) => {
  if (!Array.isArray(slabs) || slabs.length === 0) return -1;

  const targetType = normalize(vehicleType);
  const indexed = slabs.map((slab, index) => ({ slab, index }));
  const typeMatches = targetType
    ? indexed.filter(({ slab }) => normalize(slab.vehicleType) === targetType)
    : indexed;
  const pool = typeMatches.length > 0 ? typeMatches : indexed;
  const shiftMatches = shiftHours
    ? pool.filter(({ slab }) => Number(slab.contractHours) === Number(shiftHours))
    : pool;
  const candidates = shiftMatches.length > 0 ? shiftMatches : pool;

  let bestIndex = candidates[0].index;
  let bestTotal = Number.POSITIVE_INFINITY;

  candidates.forEach(({ slab, index }) => {
    const computed = computeSlabLineClient({
      ...slab,
      actualKm,
      extraHours,
      billableDays,
      billingBasis,
    });
    if (computed.lineTotal < bestTotal) {
      bestTotal = computed.lineTotal;
      bestIndex = index;
    }
  });

  return bestIndex;
};

export const computeTaxBreakupClient = ({ taxableAmount, taxMeta, tenantState, partyState }) => {
  const safeTaxable = round2(taxableAmount);
  const rate = Number(taxMeta?.rate) || 0;
  const mechanism = taxMeta?.mechanism || 'exempt';

  if (mechanism === 'exempt' || rate <= 0 || safeTaxable <= 0) {
    return {
      cgst: { rate: 0, amount: 0 },
      sgst: { rate: 0, amount: 0 },
      igst: { rate: 0, amount: 0 },
      totalTax: 0,
      payableTax: 0,
    };
  }

  const isIntraState =
    Boolean(normalize(tenantState)) &&
    Boolean(normalize(partyState)) &&
    normalize(tenantState) === normalize(partyState);

  if (isIntraState) {
    const half = round2(rate / 2);
    const cgstAmt = round2((safeTaxable * half) / 100);
    const sgstAmt = round2((safeTaxable * half) / 100);
    const totalTax = round2(cgstAmt + sgstAmt);
    return {
      cgst: { rate: half, amount: cgstAmt },
      sgst: { rate: half, amount: sgstAmt },
      igst: { rate: 0, amount: 0 },
      totalTax,
      payableTax: mechanism === 'fcm' ? totalTax : 0,
    };
  }

  const igstAmt = round2((safeTaxable * rate) / 100);
  return {
    cgst: { rate: 0, amount: 0 },
    sgst: { rate: 0, amount: 0 },
    igst: { rate, amount: igstAmt },
    totalTax: igstAmt,
    payableTax: mechanism === 'fcm' ? igstAmt : 0,
  };
};
