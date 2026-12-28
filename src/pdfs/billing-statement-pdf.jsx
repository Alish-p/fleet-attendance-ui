import dayjs from 'dayjs';
import { Svg, Page, Text, View, Font, Rect, Image, Document, StyleSheet } from '@react-pdf/renderer';

import { getTenantLogoUrl, getTenantSignatureUrl } from 'src/utils/tenant-branding';

import {
  formatQty,
  PDF_COLORS,
  formatMoney,
  summarizeLogs,
  summarizeLines,
  getStatusStyle,
  getDocumentMeta,
  getAccentPalette,
  isRasterImageSrc,
  formatPartyAddress,
  formatTenantAddress,
  formatAmountInWords,
  formatStateWithCode,
  getBankDetailEntries,
  getAttendanceStatusStyle,
} from './billing-statement-pdf.utils';

// ----------------------------------------------------------------------

try {
  Font.register({
    family: 'Roboto',
    fonts: [
      { src: '/fonts/Roboto-Regular.ttf', fontWeight: 400 },
      { src: '/fonts/Roboto-Bold.ttf', fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
} catch {
  // Font already registered or non-browser environment
}

const createStyles = (accent, isCancelled) =>
  StyleSheet.create({
    page: {
      fontFamily: 'Roboto',
      fontSize: 8,
      color: PDF_COLORS.ink,
      backgroundColor: PDF_COLORS.white,
      paddingTop: 22,
      paddingBottom: 42,
      paddingHorizontal: 26,
      lineHeight: 1.35,
    },
    accentBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 5,
      backgroundColor: isCancelled ? PDF_COLORS.danger : accent.dark,
    },
    cancelledBanner: {
      marginTop: 10,
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderRadius: 4,
      backgroundColor: PDF_COLORS.dangerBg,
      borderWidth: 0.75,
      borderColor: PDF_COLORS.dangerBorder,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    cancelledBannerText: {
      fontSize: 7.5,
      fontWeight: 700,
      color: PDF_COLORS.danger,
      letterSpacing: 0.4,
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginTop: 4,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: PDF_COLORS.border,
    },
    brandBlock: {
      width: '58%',
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingRight: 12,
    },
    brandTextBlock: {
      flex: 1,
      marginLeft: 10,
    },
    companyName: {
      fontSize: 15,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
      lineHeight: 1.2,
    },
    companyTagline: {
      fontSize: 7.5,
      color: accent.dark,
      fontWeight: 700,
      marginTop: 1,
    },
    companyMeta: {
      fontSize: 7.5,
      color: PDF_COLORS.textSecondary,
      marginTop: 2,
      lineHeight: 1.35,
    },
    companyTaxRow: {
      fontSize: 7.2,
      color: PDF_COLORS.ink,
      marginTop: 3,
    },
    docBlock: {
      width: '42%',
      alignItems: 'flex-end',
    },
    docEyebrow: {
      fontSize: 10,
      fontWeight: 700,
      color: isCancelled ? PDF_COLORS.danger : accent.dark,
      letterSpacing: 1.2,
    },
    docSubtitle: {
      fontSize: 7.2,
      color: PDF_COLORS.textSecondary,
      marginTop: 1,
    },
    docNo: {
      fontSize: 12.5,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
      marginTop: 5,
      textAlign: 'right',
    },
    statusRow: {
      flexDirection: 'row',
      marginTop: 6,
      alignItems: 'center',
      justifyContent: 'flex-end',
    },
    badge: {
      paddingVertical: 2,
      paddingHorizontal: 7,
      borderRadius: 10,
      borderWidth: 0.6,
      fontSize: 6.5,
      fontWeight: 700,
      letterSpacing: 0.4,
    },
    detailsCard: {
      marginTop: 12,
      flexDirection: 'row',
      backgroundColor: PDF_COLORS.surface,
      borderWidth: 0.75,
      borderColor: PDF_COLORS.border,
      borderRadius: 5,
      paddingVertical: 9,
      paddingHorizontal: 11,
    },
    partyCol: {
      width: '51%',
      paddingRight: 12,
      borderRightWidth: 0.75,
      borderRightColor: PDF_COLORS.border,
    },
    metaCol: {
      width: '49%',
      paddingLeft: 12,
    },
    sectionEyebrow: {
      fontSize: 6.6,
      fontWeight: 700,
      color: PDF_COLORS.textSecondary,
      letterSpacing: 0.9,
      marginBottom: 4,
    },
    partyName: {
      fontSize: 9.8,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
      marginBottom: 2,
    },
    partyText: {
      fontSize: 7.4,
      color: PDF_COLORS.textSecondary,
      lineHeight: 1.35,
      marginBottom: 1.5,
    },
    partyTaxLine: {
      fontSize: 7.3,
      color: PDF_COLORS.ink,
      marginTop: 2,
    },
    metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 2.8,
    },
    metaLabel: {
      fontSize: 7.2,
      color: PDF_COLORS.textSecondary,
      width: '36%',
    },
    metaValue: {
      fontSize: 7.3,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
      width: '64%',
      textAlign: 'right',
    },
    kpiRow: {
      flexDirection: 'row',
      marginTop: 10,
      marginBottom: 12,
      gap: 8,
    },
    kpiCard: {
      flex: 1,
      borderWidth: 0.75,
      borderColor: PDF_COLORS.border,
      borderRadius: 4,
      paddingVertical: 6,
      paddingHorizontal: 9,
      backgroundColor: PDF_COLORS.white,
    },
    kpiCardHighlight: {
      flex: 1.35,
      borderWidth: 0.9,
      borderColor: isCancelled ? PDF_COLORS.dangerBorder : accent.dark,
      borderRadius: 4,
      paddingVertical: 6,
      paddingHorizontal: 10,
      backgroundColor: isCancelled ? PDF_COLORS.dangerBg : accent.tint,
    },
    kpiLabel: {
      fontSize: 6.2,
      fontWeight: 700,
      color: PDF_COLORS.textSecondary,
      letterSpacing: 0.6,
      marginBottom: 2,
    },
    kpiValue: {
      fontSize: 10.5,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
    },
    kpiValueHighlight: {
      fontSize: 11,
      fontWeight: 700,
      color: isCancelled ? PDF_COLORS.danger : accent.darker,
    },
    kpiSub: {
      fontSize: 6.1,
      color: PDF_COLORS.textMuted,
      marginTop: 1,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 4,
    },
    sectionTitle: {
      fontSize: 7.3,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
      letterSpacing: 0.8,
    },
    sectionHint: {
      fontSize: 6.6,
      color: PDF_COLORS.textSecondary,
    },
    table: {
      width: '100%',
      borderWidth: 0.75,
      borderColor: PDF_COLORS.border,
      borderRadius: 4,
      overflow: 'hidden',
    },
    tableHead: {
      flexDirection: 'row',
      backgroundColor: PDF_COLORS.ink,
      paddingVertical: 5.5,
      paddingHorizontal: 4,
      alignItems: 'center',
    },
    th: {
      fontSize: 6.3,
      fontWeight: 700,
      color: PDF_COLORS.white,
      letterSpacing: 0.35,
      paddingHorizontal: 3,
    },
    tableRow: {
      flexDirection: 'row',
      paddingVertical: 5.5,
      paddingHorizontal: 4,
      borderBottomWidth: 0.5,
      borderBottomColor: PDF_COLORS.border,
      alignItems: 'flex-start',
    },
    tableRowAlt: {
      backgroundColor: PDF_COLORS.surface,
    },
    tableTotalRow: {
      flexDirection: 'row',
      backgroundColor: PDF_COLORS.surfaceAlt,
      paddingVertical: 5.5,
      paddingHorizontal: 4,
      borderTopWidth: 0.9,
      borderTopColor: PDF_COLORS.ink,
      alignItems: 'center',
    },
    td: {
      fontSize: 7.1,
      color: PDF_COLORS.ink,
      paddingHorizontal: 3,
    },
    tdBold: {
      fontSize: 7.1,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
      paddingHorizontal: 3,
    },
    tdSub: {
      fontSize: 6.1,
      color: PDF_COLORS.textSecondary,
      marginTop: 1,
    },
    tdTotal: {
      fontSize: 7,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
      paddingHorizontal: 3,
    },
    right: { textAlign: 'right' },
    center: { textAlign: 'center' },
    bottomGrid: {
      flexDirection: 'row',
      marginTop: 12,
      justifyContent: 'space-between',
      alignItems: 'flex-start',
    },
    bottomLeft: {
      width: '55%',
      paddingRight: 12,
    },
    bottomRight: {
      width: '45%',
    },
    wordsBox: {
      backgroundColor: PDF_COLORS.surface,
      borderLeftWidth: 2.5,
      borderLeftColor: accent.dark,
      borderRadius: 2,
      paddingVertical: 6.5,
      paddingHorizontal: 9,
      marginBottom: 8,
    },
    wordsValue: {
      fontSize: 7.6,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
      lineHeight: 1.35,
    },
    infoCard: {
      borderWidth: 0.65,
      borderColor: PDF_COLORS.border,
      borderRadius: 4,
      paddingVertical: 6,
      paddingHorizontal: 9,
      marginBottom: 8,
      backgroundColor: PDF_COLORS.white,
    },
    bankRow: {
      flexDirection: 'row',
      marginBottom: 1.8,
    },
    bankLabel: {
      width: 62,
      fontSize: 6.9,
      color: PDF_COLORS.textSecondary,
    },
    bankValue: {
      flex: 1,
      fontSize: 7,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
    },
    summaryCard: {
      borderWidth: 0.75,
      borderColor: PDF_COLORS.border,
      borderRadius: 5,
      overflow: 'hidden',
      backgroundColor: PDF_COLORS.white,
    },
    summaryBody: {
      paddingVertical: 6,
      paddingHorizontal: 10,
    },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 2.5,
    },
    summaryLabel: {
      fontSize: 7.3,
      color: PDF_COLORS.textSecondary,
    },
    summaryLabelStrong: {
      fontSize: 7.4,
      fontWeight: 700,
      color: PDF_COLORS.ink,
    },
    summaryValue: {
      fontSize: 7.4,
      color: PDF_COLORS.inkDark,
      textAlign: 'right',
    },
    summaryDivider: {
      borderBottomWidth: 0.6,
      borderBottomColor: PDF_COLORS.border,
      marginVertical: 3,
    },
    netTotalBand: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 7,
      paddingHorizontal: 10,
      backgroundColor: isCancelled ? PDF_COLORS.dangerBg : accent.tint,
      borderTopWidth: 1.25,
      borderTopColor: isCancelled ? PDF_COLORS.danger : accent.dark,
    },
    netTotalLabel: {
      fontSize: 8.4,
      fontWeight: 700,
      color: isCancelled ? PDF_COLORS.danger : accent.darker,
      letterSpacing: 0.5,
    },
    netTotalValue: {
      fontSize: 11,
      fontWeight: 700,
      color: isCancelled ? PDF_COLORS.danger : accent.darker,
    },
    rcmNote: {
      fontSize: 6.1,
      color: PDF_COLORS.textSecondary,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderTopWidth: 0.5,
      borderTopColor: PDF_COLORS.border,
      backgroundColor: PDF_COLORS.surface,
    },
    balanceBand: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 4.5,
      paddingHorizontal: 10,
      borderTopWidth: 0.6,
      borderTopColor: PDF_COLORS.border,
      backgroundColor: PDF_COLORS.surface,
    },
    declarationCard: {
      marginTop: 12,
      flexDirection: 'row',
      borderWidth: 0.7,
      borderColor: PDF_COLORS.border,
      borderRadius: 5,
      paddingVertical: 8,
      paddingHorizontal: 10,
      backgroundColor: PDF_COLORS.surface,
    },
    declarationCol: {
      width: '65%',
      paddingRight: 12,
      borderRightWidth: 0.6,
      borderRightColor: PDF_COLORS.border,
    },
    declarationText: {
      fontSize: 6.9,
      color: PDF_COLORS.textSecondary,
      lineHeight: 1.4,
    },
    signatoryCol: {
      width: '35%',
      paddingLeft: 12,
      alignItems: 'flex-end',
      justifyContent: 'space-between',
    },
    signatoryFor: {
      fontSize: 7.2,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
      textAlign: 'right',
    },
    signatureBox: {
      height: 32,
      justifyContent: 'center',
      alignItems: 'flex-end',
      marginVertical: 3,
    },
    signatureImage: {
      width: 96,
      height: 28,
      objectFit: 'contain',
    },
    signatureLine: {
      width: 118,
      borderTopWidth: 0.7,
      borderTopColor: PDF_COLORS.borderStrong,
      paddingTop: 2.5,
      alignItems: 'flex-end',
    },
    signatureLabel: {
      fontSize: 6.8,
      color: PDF_COLORS.textSecondary,
    },
    footer: {
      position: 'absolute',
      left: 26,
      right: 26,
      bottom: 12,
      paddingTop: 6,
      borderTopWidth: 0.6,
      borderTopColor: PDF_COLORS.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    footerText: {
      fontSize: 6.3,
      color: PDF_COLORS.textMuted,
    },
    footerBold: {
      fontSize: 6.3,
      fontWeight: 700,
      color: PDF_COLORS.textSecondary,
    },
    annexureHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      paddingBottom: 5,
      marginBottom: 6,
      borderBottomWidth: 1,
      borderBottomColor: PDF_COLORS.border,
    },
    annexureKpiRow: {
      flexDirection: 'row',
      marginTop: 2,
      marginBottom: 8,
      gap: 8,
    },
    annexureTitle: {
      fontSize: 11,
      fontWeight: 700,
      color: PDF_COLORS.inkDark,
      letterSpacing: 0.4,
    },
    annexureRef: {
      fontSize: 7.2,
      color: PDF_COLORS.textSecondary,
      textAlign: 'right',
    },
    logRow: {
      flexDirection: 'row',
      paddingVertical: 2.75,
      paddingHorizontal: 4,
      borderBottomWidth: 0.45,
      borderBottomColor: PDF_COLORS.border,
      alignItems: 'center',
    },
    logPill: {
      paddingVertical: 1.5,
      paddingHorizontal: 5,
      borderRadius: 8,
      fontSize: 5.9,
      fontWeight: 700,
      alignSelf: 'flex-start',
    },
    miniTableRow: {
      flexDirection: 'row',
      paddingVertical: 2.5,
      borderBottomWidth: 0.4,
      borderBottomColor: PDF_COLORS.border,
    },
  });

// ----------------------------------------------------------------------

function BrandLogo({ tenant, accent, size = 40 }) {
  const logoUrl = getTenantLogoUrl(tenant, { fallback: false });

  if (isRasterImageSrc(logoUrl)) {
    return (
      <Image
        src={logoUrl}
        style={{ width: size, height: size, objectFit: 'contain', borderRadius: 4 }}
      />
    );
  }

  const initial = (tenant?.name || 'F').trim().charAt(0).toUpperCase() || 'F';

  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Rect x={0} y={0} width={size} height={size} rx={7} ry={7} fill={accent.dark} />
      </Svg>
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: PDF_COLORS.white, fontSize: Math.round(size * 0.5), fontWeight: 700 }}>
          {initial}
        </Text>
      </View>
    </View>
  );
}

function StatusBadge({ status, styles }) {
  const meta = getStatusStyle(status);
  return (
    <Text
      style={[
        styles.badge,
        { color: meta.color, backgroundColor: meta.bg, borderColor: meta.border },
      ]}
    >
      {meta.label}
    </Text>
  );
}

function InfoRow({ label, value, styles }) {
  if (!value) return null;
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function KpiCard({ label, value, sub, highlight = false, styles }) {
  return (
    <View style={highlight ? styles.kpiCardHighlight : styles.kpiCard}>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={highlight ? styles.kpiValueHighlight : styles.kpiValue}>{value}</Text>
      {sub ? <Text style={styles.kpiSub}>{sub}</Text> : null}
    </View>
  );
}

function PageFooter({ docNo, generatedAt, styles }) {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.footerText}>
        <Text style={styles.footerBold}>{docNo}</Text>
        {'  •  '}Generated {dayjs(generatedAt).format('DD MMM YYYY, h:mm A')}
      </Text>
      <Text style={styles.footerText}>Computer-generated statement</Text>
      <Text
        style={styles.footerBold}
        render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
      />
    </View>
  );
}

// ----------------------------------------------------------------------

function SlabBreakdownTable({ lines, styles }) {
  const totals = summarizeLines(lines);
  const hasProrata = lines.some((line) => line?.billingBasis === 'prorata');
  const hasAnyPenalty = totals.penaltyAmount > 0;

  return (
    <View>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>SERVICE & SLAB BREAKDOWN</Text>
        <Text style={styles.sectionHint}>
          {hasProrata ? 'Includes pro-rata billing calculation' : 'All amounts in INR (₹)'}
        </Text>
      </View>

      <View style={styles.table}>
        <View style={styles.tableHead} fixed>
          <Text style={[styles.th, styles.center, { width: '4%' }]}>#</Text>
          <Text style={[styles.th, { width: '17%' }]}>VEHICLE / SLOT</Text>
          <Text style={[styles.th, { width: '14%' }]}>CONTRACT SLAB</Text>
          <Text style={[styles.th, styles.right, { width: '5%' }]}>DAYS</Text>
          <Text style={[styles.th, styles.right, { width: '8%' }]}>ACT. KM</Text>
          <Text style={[styles.th, styles.right, { width: '11%' }]}>BASE RATE</Text>
          <Text style={[styles.th, styles.right, { width: '11%' }]}>EXTRA KM</Text>
          <Text style={[styles.th, styles.right, { width: '9%' }]}>EXTRA HRS</Text>
          <Text style={[styles.th, styles.right, { width: '9%' }]}>PENALTY</Text>
          <Text style={[styles.th, styles.right, { width: '12%' }]}>AMOUNT</Text>
        </View>

        {lines.map((line, idx) => {
          const isProrata = line?.billingBasis === 'prorata';
          const effectiveBase = line?.effectiveBaseRate ?? line?.baseRate ?? 0;
          const showBaseSub = isProrata && Number(line?.baseRate) !== Number(effectiveBase);
          const slotMeta = [line?.deploymentCode, line?.vehicleType].filter(Boolean).join(' • ');
          const slabSub = isProrata
            ? `${line?.monthlyDays || 30}d • Pro-rata (${formatQty(line?.effectiveMonthlyKm)}\u00A0km)`
            : `${line?.monthlyDays || 30} days • Full`;

          return (
            <View
              key={`${line?.vehicleNo || 'line'}-${idx}`}
              style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
              wrap={false}
            >
              <Text style={[styles.td, styles.center, { width: '4%', color: PDF_COLORS.textMuted }]}>
                {idx + 1}
              </Text>
              <View style={[styles.td, { width: '17%' }]}>
                <Text style={{ fontWeight: 700, color: PDF_COLORS.inkDark }}>
                  {line?.vehicleNo || line?.deploymentCode || '—'}
                </Text>
                {slotMeta ? <Text style={styles.tdSub}>{slotMeta}</Text> : null}
                {line?.remarks ? <Text style={styles.tdSub}>Note: {line.remarks}</Text> : null}
              </View>
              <View style={[styles.td, { width: '14%' }]}>
                <Text>
                  {formatQty(line?.monthlyKm)} km • {formatQty(line?.contractHours)} hrs
                </Text>
                <Text style={styles.tdSub}>{slabSub}</Text>
              </View>
              <Text style={[styles.td, styles.right, { width: '5%' }]}>
                {formatQty(line?.billableDays)}
              </Text>
              <Text style={[styles.td, styles.right, { width: '8%' }]}>
                {formatQty(line?.actualKm)}
              </Text>
              <View style={[styles.td, styles.right, { width: '11%' }]}>
                <Text>{formatMoney(effectiveBase)}</Text>
                {showBaseSub ? (
                  <Text style={styles.tdSub}>of {formatMoney(line?.baseRate)}</Text>
                ) : null}
              </View>
              <View style={[styles.td, styles.right, { width: '11%' }]}>
                <Text>{line?.extraKmAmount > 0 ? formatMoney(line.extraKmAmount) : '—'}</Text>
                {line?.extraKm > 0 ? (
                  <Text style={styles.tdSub}>
                    {formatQty(line.extraKm)} × ₹{formatQty(line.extraKmRate)}
                  </Text>
                ) : null}
              </View>
              <View style={[styles.td, styles.right, { width: '9%' }]}>
                <Text>{line?.extraHourAmount > 0 ? formatMoney(line.extraHourAmount) : '—'}</Text>
                {line?.extraHours > 0 ? (
                  <Text style={styles.tdSub}>
                    {formatQty(line.extraHours)} × ₹{formatQty(line.extraHourRate)}
                  </Text>
                ) : null}
              </View>
              <Text
                style={[
                  styles.td,
                  styles.right,
                  {
                    width: '9%',
                    color: line?.penaltyAmount > 0 ? PDF_COLORS.danger : PDF_COLORS.textMuted,
                  },
                ]}
              >
                {line?.penaltyAmount > 0 ? formatMoney(-line.penaltyAmount) : '—'}
              </Text>
              <Text style={[styles.tdBold, styles.right, { width: '12%' }]}>
                {formatMoney(line?.lineTotal)}
              </Text>
            </View>
          );
        })}

        <View style={styles.tableTotalRow} wrap={false}>
          <Text style={[styles.tdTotal, { width: '35%' }]}>
            TOTAL ({lines.length} {lines.length === 1 ? 'vehicle' : 'vehicles'})
          </Text>
          <Text style={[styles.tdTotal, styles.right, { width: '5%' }]}>
            {formatQty(totals.billableDays)}
          </Text>
          <Text style={[styles.tdTotal, styles.right, { width: '8%' }]}>
            {formatQty(totals.actualKm)}
          </Text>
          <Text style={[styles.tdTotal, styles.right, { width: '11%' }]}>
            {formatMoney(totals.baseRate)}
          </Text>
          <Text style={[styles.tdTotal, styles.right, { width: '11%' }]}>
            {totals.extraKmAmount > 0 ? formatMoney(totals.extraKmAmount) : '—'}
          </Text>
          <Text style={[styles.tdTotal, styles.right, { width: '9%' }]}>
            {totals.extraHourAmount > 0 ? formatMoney(totals.extraHourAmount) : '—'}
          </Text>
          <Text
            style={[
              styles.tdTotal,
              styles.right,
              { width: '9%', color: hasAnyPenalty ? PDF_COLORS.danger : PDF_COLORS.textMuted },
            ]}
          >
            {hasAnyPenalty ? formatMoney(-totals.penaltyAmount) : '—'}
          </Text>
          <Text style={[styles.tdTotal, styles.right, { width: '12%' }]}>
            {formatMoney(totals.lineTotal)}
          </Text>
        </View>
      </View>
    </View>
  );
}

function FinancialSummarySection({ doc, tenant, party, isVendor, meta, styles }) {
  const netAmount = isVendor ? doc?.netPayable : doc?.netTotal;
  const bankDetails = isVendor ? party?.bankDetails : tenant?.bankDetails;
  const bankEntries = getBankDetailEntries(bankDetails);
  const additionalCharges = Array.isArray(doc?.additionalCharges) ? doc.additionalCharges : [];
  const hasAdditionalCharges = additionalCharges.length > 0 || Number(doc?.additionalChargesTotal) !== 0;
  const rcmSuffix = meta.isRcm ? ' (RCM*)' : '';
  const hasTaxRows =
    doc?.taxBreakup?.cgst?.amount > 0 ||
    doc?.taxBreakup?.sgst?.amount > 0 ||
    doc?.taxBreakup?.igst?.amount > 0;
  const totalReceived = Number(doc?.totalReceived) || 0;
  const balanceDue = Math.max(0, (Number(netAmount) || 0) - totalReceived);
  const payments = !isVendor && Array.isArray(doc?.payments) ? doc.payments : [];
  const showTaxableRow =
    !isVendor &&
    hasAdditionalCharges &&
    Number(doc?.totalAmountBeforeTax) > 0 &&
    Number(doc?.totalAmountBeforeTax) !== Number(doc?.subtotal);

  return (
    <View style={styles.bottomGrid} wrap={false}>
      <View style={styles.bottomLeft}>
        <View style={styles.wordsBox}>
          <Text style={styles.sectionEyebrow}>AMOUNT IN WORDS</Text>
          <Text style={styles.wordsValue}>{formatAmountInWords(netAmount)}</Text>
        </View>

        {bankEntries.length > 0 && (
          <View style={styles.infoCard}>
            <Text style={styles.sectionEyebrow}>
              {isVendor ? 'PAYEE BANK DETAILS' : 'BANK DETAILS FOR PAYMENT'}
            </Text>
            {bankEntries.map(([label, value]) => (
              <View key={label} style={styles.bankRow}>
                <Text style={styles.bankLabel}>{label}</Text>
                <Text style={styles.bankValue}>{value}</Text>
              </View>
            ))}
          </View>
        )}

        {doc?.notes ? (
          <View style={styles.infoCard}>
            <Text style={styles.sectionEyebrow}>NOTES</Text>
            <Text style={styles.declarationText}>{doc.notes}</Text>
          </View>
        ) : null}

        {payments.length > 0 && (
          <View style={styles.infoCard}>
            <Text style={styles.sectionEyebrow}>PAYMENTS RECEIVED</Text>
            {payments.map((payment, idx) => (
              <View key={payment?._id || idx} style={styles.miniTableRow}>
                <Text style={{ width: '28%', fontSize: 6.7, color: PDF_COLORS.textSecondary }}>
                  {payment?.date ? dayjs(payment.date).format('DD MMM YYYY') : '—'}
                </Text>
                <Text style={{ width: '42%', fontSize: 6.7, color: PDF_COLORS.ink }}>
                  {[payment?.method, payment?.referenceNo].filter(Boolean).join(' • ') || 'Payment'}
                </Text>
                <Text
                  style={{
                    width: '30%',
                    fontSize: 6.7,
                    fontWeight: 700,
                    color: PDF_COLORS.success,
                    textAlign: 'right',
                  }}
                >
                  {formatMoney(payment?.amount)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.bottomRight}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryBody}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabelStrong}>Subtotal</Text>
              <Text style={[styles.summaryValue, { fontWeight: 700 }]}>
                {formatMoney(doc?.subtotal)}
              </Text>
            </View>

            {!isVendor &&
              additionalCharges.map((charge, idx) => (
                <View key={`${charge?.label}-${idx}`} style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{charge?.label || 'Additional Charge'}</Text>
                  <Text style={styles.summaryValue}>{formatMoney(charge?.amount)}</Text>
                </View>
              ))}

            {!isVendor && additionalCharges.length === 0 && Number(doc?.additionalChargesTotal) !== 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Additional Charges</Text>
                <Text style={styles.summaryValue}>{formatMoney(doc.additionalChargesTotal)}</Text>
              </View>
            )}

            {showTaxableRow && (
              <>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabelStrong}>Taxable Value</Text>
                  <Text style={[styles.summaryValue, { fontWeight: 700 }]}>
                    {formatMoney(doc.totalAmountBeforeTax)}
                  </Text>
                </View>
              </>
            )}

            {hasTaxRows && <View style={styles.summaryDivider} />}

            {doc?.taxBreakup?.cgst?.amount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  CGST ({formatQty(doc.taxBreakup.cgst.rate)}%){rcmSuffix}
                </Text>
                <Text
                  style={[
                    styles.summaryValue,
                    meta.isRcm && { color: PDF_COLORS.textSecondary },
                  ]}
                >
                  {formatMoney(doc.taxBreakup.cgst.amount)}
                </Text>
              </View>
            )}
            {doc?.taxBreakup?.sgst?.amount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  SGST ({formatQty(doc.taxBreakup.sgst.rate)}%){rcmSuffix}
                </Text>
                <Text
                  style={[
                    styles.summaryValue,
                    meta.isRcm && { color: PDF_COLORS.textSecondary },
                  ]}
                >
                  {formatMoney(doc.taxBreakup.sgst.amount)}
                </Text>
              </View>
            )}
            {doc?.taxBreakup?.igst?.amount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  IGST ({formatQty(doc.taxBreakup.igst.rate)}%){rcmSuffix}
                </Text>
                <Text
                  style={[
                    styles.summaryValue,
                    meta.isRcm && { color: PDF_COLORS.textSecondary },
                  ]}
                >
                  {formatMoney(doc.taxBreakup.igst.amount)}
                </Text>
              </View>
            )}

            {isVendor &&
              additionalCharges.map((charge, idx) => (
                <View key={`${charge?.label}-${idx}`} style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{charge?.label || 'Additional Charge'}</Text>
                  <Text style={styles.summaryValue}>{formatMoney(charge?.amount)}</Text>
                </View>
              ))}

            {isVendor && additionalCharges.length === 0 && Number(doc?.additionalChargesTotal) !== 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Additional Charges</Text>
                <Text style={styles.summaryValue}>{formatMoney(doc.additionalChargesTotal)}</Text>
              </View>
            )}

            {isVendor && (doc?.tdsAmount > 0 || doc?.totalAdvances > 0) && (
              <View style={styles.summaryDivider} />
            )}

            {isVendor && doc?.tdsAmount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>TDS ({formatQty(doc.tdsPercentage)}%)</Text>
                <Text style={[styles.summaryValue, { color: PDF_COLORS.danger }]}>
                  {formatMoney(-doc.tdsAmount)}
                </Text>
              </View>
            )}

            {isVendor && doc?.totalAdvances > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Advances Recovered</Text>
                <Text style={[styles.summaryValue, { color: PDF_COLORS.danger }]}>
                  {formatMoney(-doc.totalAdvances)}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.netTotalBand}>
            <Text style={styles.netTotalLabel}>{isVendor ? 'NET PAYABLE' : 'NET TOTAL'}</Text>
            <Text style={styles.netTotalValue}>{formatMoney(netAmount)}</Text>
          </View>

          {!isVendor && totalReceived > 0 && (
            <>
              <View style={styles.balanceBand}>
                <Text style={styles.summaryLabel}>Amount Received</Text>
                <Text style={[styles.summaryValue, { color: PDF_COLORS.success, fontWeight: 700 }]}>
                  {formatMoney(totalReceived)}
                </Text>
              </View>
              <View style={styles.balanceBand}>
                <Text style={styles.summaryLabelStrong}>Balance Due</Text>
                <Text style={[styles.summaryValue, { fontWeight: 700 }]}>
                  {formatMoney(balanceDue)}
                </Text>
              </View>
            </>
          )}

          {meta.isRcm && hasTaxRows && (
            <Text style={styles.rcmNote}>
              *GST payable by recipient under Reverse Charge Mechanism; excluded from total above.
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

function DeclarationSignatory({ tenant, meta, styles }) {
  const signatureUrl = getTenantSignatureUrl(tenant);
  const canShowSignature = isRasterImageSrc(signatureUrl);

  return (
    <View style={styles.declarationCard} wrap={false}>
      <View style={styles.declarationCol}>
        <Text style={styles.sectionEyebrow}>{meta.declarationTitle}</Text>
        <Text style={styles.declarationText}>{meta.declarationBody}</Text>
      </View>
      <View style={styles.signatoryCol}>
        <Text style={styles.signatoryFor}>{meta.signatoryLabel}</Text>
        <View style={styles.signatureBox}>
          {canShowSignature ? (
            <Image src={signatureUrl} style={styles.signatureImage} />
          ) : null}
        </View>
        <View style={styles.signatureLine}>
          <Text style={styles.signatureLabel}>Authorised Signatory</Text>
        </View>
      </View>
    </View>
  );
}

function RecoveredAdvancesTable({ advances, styles }) {
  const totalRecovered = advances.reduce((sum, adv) => sum + (Number(adv?.amount) || 0), 0);

  return (
    <View style={{ marginBottom: 14 }}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>
          RECOVERED ADVANCES BREAKDOWN ({advances.length})
        </Text>
        <Text style={styles.sectionHint}>Deducted from gross settlement</Text>
      </View>

      <View style={styles.table}>
        <View style={styles.tableHead} fixed>
          <Text style={[styles.th, { width: '16%' }]}>DATE</Text>
          <Text style={[styles.th, { width: '18%' }]}>VEHICLE NO</Text>
          <Text style={[styles.th, { width: '22%' }]}>ADVANCE TYPE</Text>
          <Text style={[styles.th, { width: '28%' }]}>REMARKS</Text>
          <Text style={[styles.th, styles.right, { width: '16%' }]}>AMOUNT</Text>
        </View>

        {advances.map((adv, idx) => (
          <View
            key={adv?.advanceId || idx}
            style={[styles.logRow, idx % 2 === 1 && styles.tableRowAlt]}
            wrap={false}
          >
            <Text style={[styles.td, { width: '16%' }]}>
              {adv?.date ? dayjs(adv.date).format('DD MMM YYYY') : '—'}
            </Text>
            <Text style={[styles.tdBold, { width: '18%' }]}>{adv?.vehicleNo || 'Fleet'}</Text>
            <Text style={[styles.td, { width: '22%' }]}>{adv?.advanceType || '—'}</Text>
            <Text style={[styles.td, { width: '28%', color: PDF_COLORS.textSecondary }]}>
              {adv?.remarks || '—'}
            </Text>
            <Text style={[styles.tdBold, styles.right, { width: '16%', color: PDF_COLORS.danger }]}>
              {formatMoney(adv?.amount)}
            </Text>
          </View>
        ))}

        <View style={styles.tableTotalRow} wrap={false}>
          <Text style={[styles.tdTotal, { width: '84%' }]}>TOTAL ADVANCES RECOVERED</Text>
          <Text style={[styles.tdTotal, styles.right, { width: '16%', color: PDF_COLORS.danger }]}>
            {formatMoney(totalRecovered)}
          </Text>
        </View>
      </View>
    </View>
  );
}

function AttendanceAnnexureTable({ logs, styles }) {
  const summary = summarizeLogs(logs);
  const { hasPenalties, hasShiftTimes, hasRemarks } = summary;

  // Allocate widths cleanly summing to 100% without leaving empty columns
  const cols = hasPenalties
    ? {
        date: '12%',
        slot: '8%',
        vehicle: '13%',
        status: '12%',
        shift: '11%',
        startKm: '8%',
        endKm: '8%',
        runKm: '7%',
        hrs: '12%',
        penalty: '9%',
      }
    : hasRemarks
      ? {
          date: '12%',
          slot: '8%',
          vehicle: '13%',
          status: '12%',
          shift: hasShiftTimes ? '11%' : '0%',
          startKm: '8%',
          endKm: '8%',
          runKm: '7%',
          hrs: '10%',
          remarks: hasShiftTimes ? '11%' : '22%',
        }
      : {
          date: '14%',
          slot: '10%',
          vehicle: '15%',
          status: '14%',
          shift: '11%',
          startKm: '9%',
          endKm: '9%',
          runKm: '8%',
          hrs: '10%',
        };

  const totalLabelWidth = `${
    parseFloat(cols.date) +
    parseFloat(cols.slot) +
    parseFloat(cols.vehicle) +
    parseFloat(cols.status) +
    parseFloat(cols.shift) +
    parseFloat(cols.startKm) +
    parseFloat(cols.endKm)
  }%`;

  const statusBreakdown = [
    summary.present > 0 ? `${summary.present} Present` : '',
    summary.replacement > 0 ? `${summary.replacement} Rep.` : '',
    summary.halfDay > 0 ? `${summary.halfDay} Half` : '',
    summary.absent > 0 ? `${summary.absent} Absent` : '',
    summary.breakdown > 0 ? `${summary.breakdown} Brk.` : '',
    summary.weekOff > 0 ? `${summary.weekOff} Off` : '',
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <View>
      <View style={styles.annexureKpiRow}>
        <KpiCard label="LOGGED DAYS" value={formatQty(logs.length)} sub={statusBreakdown} styles={styles} />
        <KpiCard label="TOTAL RUN KM" value={`${formatQty(summary.totalKm)} km`} styles={styles} />
        <KpiCard
          label="DUTY / EXTRA HRS"
          value={`${formatQty(summary.dutyHours)}h${summary.extraHours > 0 ? ` (+${formatQty(summary.extraHours)}h)` : ''}`}
          styles={styles}
        />
        {hasPenalties && (
          <KpiCard
            label="TOTAL PENALTY"
            value={formatMoney(summary.penaltyAmount)}
            styles={styles}
          />
        )}
      </View>

      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>INCLUDED ATTENDANCE DAYS ({logs.length})</Text>
        <Text style={styles.sectionHint}>Chronological daily duty log</Text>
      </View>

      <View style={styles.table}>
        <View style={styles.tableHead} fixed>
          <Text style={[styles.th, { width: cols.date }]}>DATE</Text>
          <Text style={[styles.th, { width: cols.slot }]}>SLOT</Text>
          <Text style={[styles.th, { width: cols.vehicle }]}>VEHICLE</Text>
          <Text style={[styles.th, { width: cols.status }]}>STATUS</Text>
          {cols.shift !== '0%' && <Text style={[styles.th, { width: cols.shift }]}>SHIFT</Text>}
          <Text style={[styles.th, styles.right, { width: cols.startKm }]}>START KM</Text>
          <Text style={[styles.th, styles.right, { width: cols.endKm }]}>END KM</Text>
          <Text style={[styles.th, styles.right, { width: cols.runKm }]}>RUN KM</Text>
          <Text style={[styles.th, styles.right, { width: cols.hrs }]}>HRS / EXT</Text>
          {hasPenalties && (
            <Text style={[styles.th, styles.right, { width: cols.penalty }]}>PENALTY</Text>
          )}
          {!hasPenalties && hasRemarks && (
            <Text style={[styles.th, { width: cols.remarks }]}>REMARKS</Text>
          )}
        </View>

        {logs.map((log, idx) => {
          const statusStyle = getAttendanceStatusStyle(log?.status);
          const dateLabel = log?.dateKey ? dayjs(log.dateKey).format('DD MMM YYYY') : '—';
          const shiftText =
            log?.startTime || log?.endTime
              ? `${log?.startTime || '—'}–${log?.endTime || '—'}`
              : '—';
          const hrsText = `${formatQty(log?.dutyHours)}h${log?.extraHours > 0 ? ` (+${formatQty(log.extraHours)}h)` : ''}`;

          return (
            <View
              key={log?._id || `${log?.dateKey}-${idx}`}
              style={[styles.logRow, idx % 2 === 1 && styles.tableRowAlt]}
              wrap={false}
            >
              <Text style={[styles.td, { width: cols.date }]}>{dateLabel}</Text>
              <Text style={[styles.td, { width: cols.slot, color: PDF_COLORS.textSecondary }]}>
                {log?.deploymentId?.deploymentCode || '—'}
              </Text>
              <Text style={[styles.tdBold, { width: cols.vehicle }]}>
                {log?.actualVehicleId?.vehicleNo || '—'}
              </Text>
              <View style={[styles.td, { width: cols.status }]}>
                <Text style={[styles.logPill, { color: statusStyle.color, backgroundColor: statusStyle.bg }]}>
                  {statusStyle.label}
                </Text>
              </View>
              {cols.shift !== '0%' && (
                <Text style={[styles.td, { width: cols.shift, color: PDF_COLORS.textSecondary }]}>
                  {shiftText}
                </Text>
              )}
              <Text style={[styles.td, styles.right, { width: cols.startKm }]}>
                {log?.startKm != null ? formatQty(log.startKm) : '—'}
              </Text>
              <Text style={[styles.td, styles.right, { width: cols.endKm }]}>
                {log?.endKm != null ? formatQty(log.endKm) : '—'}
              </Text>
              <Text style={[styles.tdBold, styles.right, { width: cols.runKm }]}>
                {formatQty(log?.totalKm)}
              </Text>
              <Text style={[styles.td, styles.right, { width: cols.hrs }]}>{hrsText}</Text>
              {hasPenalties && (
                <Text
                  style={[
                    styles.td,
                    styles.right,
                    {
                      width: cols.penalty,
                      color: log?.penaltyAmount > 0 ? PDF_COLORS.danger : PDF_COLORS.textMuted,
                    },
                  ]}
                >
                  {log?.penaltyAmount > 0 ? formatMoney(log.penaltyAmount) : '—'}
                </Text>
              )}
              {!hasPenalties && hasRemarks && (
                <Text style={[styles.td, { width: cols.remarks, color: PDF_COLORS.textSecondary }]}>
                  {log?.remarks || '—'}
                </Text>
              )}
            </View>
          );
        })}

        <View style={styles.tableTotalRow} wrap={false}>
          <Text style={[styles.tdTotal, { width: totalLabelWidth }]}>
            TOTAL ({logs.length} {logs.length === 1 ? 'day' : 'days'})
          </Text>
          <Text style={[styles.tdTotal, styles.right, { width: cols.runKm }]}>
            {formatQty(summary.totalKm)}
          </Text>
          <Text style={[styles.tdTotal, styles.right, { width: cols.hrs }]}>
            {`${formatQty(summary.dutyHours)}h${summary.extraHours > 0 ? ` (+${formatQty(summary.extraHours)}h)` : ''}`}
          </Text>
          {hasPenalties && (
            <Text style={[styles.tdTotal, styles.right, { width: cols.penalty, color: PDF_COLORS.danger }]}>
              {formatMoney(summary.penaltyAmount)}
            </Text>
          )}
          {!hasPenalties && hasRemarks && <Text style={[styles.tdTotal, { width: cols.remarks }]} />}
        </View>
      </View>
    </View>
  );
}

// ----------------------------------------------------------------------

export function BillingStatementPDF({ doc, tenant, mode = 'customer', logs = [] }) {
  const isVendor = mode === 'transporter';
  const accent = getAccentPalette(tenant);
  const meta = getDocumentMeta({ doc, tenant, isVendor });
  const styles = createStyles(accent, meta.isCancelled);
  const generatedAt = new Date();

  const docNo = (isVendor ? doc?.paymentNo : doc?.invoiceNo) || '—';
  const party = isVendor ? doc?.transporterId : doc?.customerId;
  const partyName = isVendor ? party?.transportName : party?.customerName;
  const partyGst = String((isVendor ? party?.gstNo : party?.GSTNo) || '').trim();
  const partyPan = String((isVendor ? party?.panNo : party?.PANNo) || '').trim();
  const partyEmail = String((isVendor ? party?.emailId : party?.email) || '').trim();
  const partyPhone = String(party?.cellNo || '').trim();
  const partyTaxLine = [partyGst ? `GSTIN: ${partyGst}` : '', partyPan ? `PAN: ${partyPan}` : '']
    .filter(Boolean)
    .join('  •  ');
  const partyContactLine = [partyPhone, partyEmail].filter(Boolean).join('  •  ');

  const tenantAddress = formatTenantAddress(tenant?.address);
  const tenantContactLine = [
    tenant?.contactDetails?.phone,
    tenant?.contactDetails?.email,
    tenant?.contactDetails?.website,
  ]
    .map((v) => String(v || '').trim())
    .filter(Boolean)
    .join('  •  ');
  const tenantTaxLine = [
    tenant?.legalInfo?.gstNumber ? `GSTIN: ${tenant.legalInfo.gstNumber}` : '',
    tenant?.legalInfo?.panNumber ? `PAN: ${tenant.legalInfo.panNumber}` : '',
  ]
    .filter(Boolean)
    .join('  •  ');

  const periodStart = doc?.billingPeriod?.startDate
    ? dayjs(doc.billingPeriod.startDate).format('DD MMM YYYY')
    : '';
  const periodEnd = doc?.billingPeriod?.endDate
    ? dayjs(doc.billingPeriod.endDate).format('DD MMM YYYY')
    : '';
  const periodLabel = periodStart && periodEnd ? `${periodStart} – ${periodEnd}` : '—';

  const contractLabel = doc?.contractId?.contractNo
    ? `${doc.contractId.contractNo}${doc.contractId.title ? ` — ${doc.contractId.title}` : ''}`
    : '';

  const lines = Array.isArray(doc?.lines) ? doc.lines : [];
  const lineTotals = summarizeLines(lines);
  const recoveredAdvances =
    isVendor && Array.isArray(doc?.recoveredAdvances) ? doc.recoveredAdvances : [];
  const hasAnnexure = logs.length > 0 || recoveredAdvances.length > 0;
  const netAmount = isVendor ? doc?.netPayable : doc?.netTotal;
  const placeOfSupply = formatStateWithCode(party?.state);

  return (
    <Document
      title={`${meta.title} - ${docNo}`}
      author={tenant?.name || 'FleetAttend'}
      subject={`${meta.subtitle} (${periodLabel})`}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.accentBar} fixed />

        {/* Header Band */}
        <View style={styles.headerRow}>
          <View style={styles.brandBlock}>
            <BrandLogo tenant={tenant} accent={accent} size={42} />
            <View style={styles.brandTextBlock}>
              <Text style={styles.companyName}>{tenant?.name || 'FleetAttend'}</Text>
              {tenant?.tagline ? <Text style={styles.companyTagline}>{tenant.tagline}</Text> : null}
              {tenantAddress ? <Text style={styles.companyMeta}>{tenantAddress}</Text> : null}
              {tenantContactLine ? (
                <Text style={styles.companyMeta}>{tenantContactLine}</Text>
              ) : null}
              {tenantTaxLine ? <Text style={styles.companyTaxRow}>{tenantTaxLine}</Text> : null}
            </View>
          </View>

          <View style={styles.docBlock}>
            <Text style={styles.docEyebrow}>{meta.title}</Text>
            <Text style={styles.docSubtitle}>{meta.subtitle}</Text>
            <Text style={styles.docNo}>{docNo}</Text>
            <View style={styles.statusRow}>
              <StatusBadge status={meta.status} styles={styles} />
            </View>
          </View>
        </View>

        {meta.isCancelled && (
          <View style={styles.cancelledBanner}>
            <Text style={styles.cancelledBannerText}>
              CANCELLED DOCUMENT — DO NOT PROCESS PAYMENT
            </Text>
            {doc?.cancellationRemarks ? (
              <Text style={[styles.cancelledBannerText, { fontWeight: 400 }]}>
                {doc.cancellationRemarks}
              </Text>
            ) : null}
          </View>
        )}

        {/* Party & Invoice Metadata Card */}
        <View style={styles.detailsCard}>
          <View style={styles.partyCol}>
            <Text style={styles.sectionEyebrow}>
              {isVendor ? 'PAY TO (TRANSPORTER)' : 'BILL TO (CUSTOMER)'}
            </Text>
            <Text style={styles.partyName}>{partyName || '—'}</Text>
            {formatPartyAddress(party) ? (
              <Text style={styles.partyText}>{formatPartyAddress(party)}</Text>
            ) : null}
            {isVendor && party?.ownerName ? (
              <Text style={styles.partyText}>Owner: {party.ownerName}</Text>
            ) : null}
            {partyContactLine ? <Text style={styles.partyText}>{partyContactLine}</Text> : null}
            {partyTaxLine ? <Text style={styles.partyTaxLine}>{partyTaxLine}</Text> : null}
          </View>

          <View style={styles.metaCol}>
            <Text style={styles.sectionEyebrow}>
              {isVendor ? 'PAYMENT DETAILS' : 'INVOICE DETAILS'}
            </Text>
            <InfoRow
              label="Issue Date"
              value={doc?.issueDate ? dayjs(doc.issueDate).format('DD MMM YYYY') : '—'}
              styles={styles}
            />
            {!isVendor && doc?.dueDate ? (
              <InfoRow
                label="Due Date"
                value={dayjs(doc.dueDate).format('DD MMM YYYY')}
                styles={styles}
              />
            ) : null}
            {isVendor && doc?.paidDate ? (
              <InfoRow
                label="Paid Date"
                value={dayjs(doc.paidDate).format('DD MMM YYYY')}
                styles={styles}
              />
            ) : null}
            {isVendor && doc?.transactionId ? (
              <InfoRow label="Transaction Ref" value={doc.transactionId} styles={styles} />
            ) : null}
            <InfoRow label="Billing Period" value={periodLabel} styles={styles} />
            {contractLabel ? <InfoRow label="Contract" value={contractLabel} styles={styles} /> : null}
            {placeOfSupply ? (
              <InfoRow label="Place of Supply" value={placeOfSupply} styles={styles} />
            ) : null}
            {!isVendor && meta.sacCode ? (
              <InfoRow label="SAC Code" value={meta.sacCode} styles={styles} />
            ) : null}
            <InfoRow label="Tax Regime" value={meta.taxLabel} styles={styles} />
            {!isVendor && (
              <InfoRow label="Reverse Charge" value={meta.isRcm ? 'Yes' : 'No'} styles={styles} />
            )}
          </View>
        </View>

        {/* Summary KPI Strip */}
        <View style={styles.kpiRow}>
          <KpiCard label="VEHICLES / SLOTS" value={formatQty(lines.length)} styles={styles} />
          <KpiCard label="BILLABLE DAYS" value={formatQty(lineTotals.billableDays)} styles={styles} />
          <KpiCard
            label="TOTAL DISTANCE"
            value={`${formatQty(lineTotals.actualKm)} km`}
            styles={styles}
          />
          <KpiCard
            label={isVendor ? 'NET PAYABLE' : 'NET TOTAL'}
            value={formatMoney(netAmount)}
            sub={meta.isRcm ? 'Excludes RCM GST' : undefined}
            highlight
            styles={styles}
          />
        </View>

        {/* Monthly Slab Lines */}
        <SlabBreakdownTable lines={lines} styles={styles} />

        {/* Amount in Words, Bank Details & Tax Summary */}
        <FinancialSummarySection
          doc={doc}
          tenant={tenant}
          party={party}
          isVendor={isVendor}
          meta={meta}
          styles={styles}
        />

        {/* Declaration & Signatory */}
        <DeclarationSignatory tenant={tenant} meta={meta} styles={styles} />

        <PageFooter docNo={docNo} generatedAt={generatedAt} styles={styles} />
      </Page>

      {hasAnnexure && (
        <Page size="A4" style={styles.page}>
          <View style={styles.accentBar} fixed />

          <View style={styles.annexureHeader} fixed>
            <View>
              <Text style={styles.annexureTitle}>
                {recoveredAdvances.length > 0 && logs.length > 0
                  ? 'ANNEXURE — ADVANCES & ATTENDANCE LOGS'
                  : logs.length > 0
                    ? 'ANNEXURE — ATTENDANCE LOGS'
                    : 'ANNEXURE — RECOVERED ADVANCES'}
              </Text>
              <Text style={{ fontSize: 6.9, color: PDF_COLORS.textSecondary, marginTop: 1 }}>
                {partyName || '—'}  •  {periodLabel}
              </Text>
            </View>
            <View>
              <Text style={[styles.annexureRef, { fontWeight: 700, color: PDF_COLORS.inkDark }]}>
                Ref: {docNo}
              </Text>
              <Text style={styles.annexureRef}>{tenant?.name || 'FleetAttend'}</Text>
            </View>
          </View>

          {recoveredAdvances.length > 0 && (
            <RecoveredAdvancesTable advances={recoveredAdvances} styles={styles} />
          )}

          {logs.length > 0 && <AttendanceAnnexureTable logs={logs} styles={styles} />}

          <PageFooter docNo={docNo} generatedAt={generatedAt} styles={styles} />
        </Page>
      )}
    </Document>
  );
}
