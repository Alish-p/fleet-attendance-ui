import dayjs from 'dayjs';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 9, fontFamily: 'Helvetica', color: '#1F2937' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  subtitle: { fontSize: 10, color: '#4B5563' },
  badge: { fontSize: 9, fontWeight: 'bold', color: '#B45309', marginBottom: 2 },
  sectionTitle: { fontSize: 11, fontWeight: 'bold', marginTop: 14, marginBottom: 6 },
  table: { width: '100%', borderWidth: 0.75, borderColor: '#D1D5DB' },
  tableRow: { flexDirection: 'row', borderBottomWidth: 0.75, borderBottomColor: '#E5E7EB' },
  tableHeader: { backgroundColor: '#F3F4F6', fontWeight: 'bold' },
  cell: { padding: 5 },
  summaryBox: { width: 220, marginLeft: 'auto', marginTop: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: '#111827',
    marginTop: 3,
    fontWeight: 'bold',
  },
  right: { textAlign: 'right' },
});

const money = (val) => `Rs. ${(Number(val) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function BillingStatementPDF({ doc, tenant, mode = 'customer', logs = [] }) {
  const isVendor = mode === 'transporter';
  const docNo = isVendor ? doc.paymentNo : doc.invoiceNo;
  const party = isVendor ? doc.transporterId : doc.customerId;
  const partyName = isVendor ? party?.transportName : party?.customerName;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.row}>
          <View>
            <Text style={styles.title}>{tenant?.name || 'FleetAttend'}</Text>
            <Text style={styles.subtitle}>
              {tenant?.address?.line1}, {tenant?.address?.city}, {tenant?.address?.state}
            </Text>
            {tenant?.legalInfo?.gstNumber && (
              <Text style={styles.subtitle}>GSTIN: {tenant.legalInfo.gstNumber}</Text>
            )}
          </View>
          <View style={styles.right}>
            <Text style={styles.badge}>
              {isVendor ? 'TRANSPORTER PAYMENT ADVICE' : 'TAX INVOICE (MONTHLY SLAB)'}
            </Text>
            <Text style={{ fontSize: 13, fontWeight: 'bold' }}>{docNo}</Text>
            <Text style={styles.subtitle}>Date: {dayjs(doc.issueDate).format('DD MMM YYYY')}</Text>
            <Text style={styles.subtitle}>
              Period: {dayjs(doc.billingPeriod?.startDate).format('DD MMM')} –{' '}
              {dayjs(doc.billingPeriod?.endDate).format('DD MMM YYYY')}
            </Text>
          </View>
        </View>

        <View style={{ marginTop: 14 }}>
          <Text style={{ fontWeight: 'bold' }}>{isVendor ? 'Pay To:' : 'Bill To:'}</Text>
          <Text>{partyName}</Text>
          <Text style={styles.subtitle}>
            {party?.address}, {party?.state}
          </Text>
          {doc.contractId?.contractNo && (
            <Text style={styles.subtitle}>Contract: {doc.contractId.contractNo}</Text>
          )}
        </View>

        <Text style={styles.sectionTitle}>Monthly Slab Breakdown</Text>
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={[styles.cell, { width: '16%' }]}>Vehicle</Text>
            <Text style={[styles.cell, { width: '18%' }]}>Slab</Text>
            <Text style={[styles.cell, styles.right, { width: '8%' }]}>Days</Text>
            <Text style={[styles.cell, styles.right, { width: '10%' }]}>KM</Text>
            <Text style={[styles.cell, styles.right, { width: '14%' }]}>Base Rate</Text>
            <Text style={[styles.cell, styles.right, { width: '11%' }]}>Extra KM</Text>
            <Text style={[styles.cell, styles.right, { width: '10%' }]}>Extra Hr</Text>
            <Text style={[styles.cell, styles.right, { width: '13%' }]}>Amount</Text>
          </View>
          {(doc.lines || []).map((line, idx) => (
            <View key={idx} style={styles.tableRow}>
              <Text style={[styles.cell, { width: '16%' }]}>
                {line.vehicleNo || line.deploymentCode}
              </Text>
              <Text style={[styles.cell, { width: '18%' }]}>
                {line.monthlyKm}km / {line.contractHours}h
              </Text>
              <Text style={[styles.cell, styles.right, { width: '8%' }]}>{line.billableDays}</Text>
              <Text style={[styles.cell, styles.right, { width: '10%' }]}>{line.actualKm}</Text>
              <Text style={[styles.cell, styles.right, { width: '14%' }]}>
                {money(line.effectiveBaseRate ?? line.baseRate)}
              </Text>
              <Text style={[styles.cell, styles.right, { width: '11%' }]}>
                {line.extraKmAmount > 0 ? money(line.extraKmAmount) : '-'}
              </Text>
              <Text style={[styles.cell, styles.right, { width: '10%' }]}>
                {line.extraHourAmount > 0 ? money(line.extraHourAmount) : '-'}
              </Text>
              <Text style={[styles.cell, styles.right, { width: '13%' }]}>
                {money(line.lineTotal)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.summaryBox}>
          <View style={styles.summaryRow}>
            <Text>Subtotal</Text>
            <Text>{money(doc.subtotal)}</Text>
          </View>
          {doc.taxBreakup?.cgst?.amount > 0 && (
            <View style={styles.summaryRow}>
              <Text>CGST ({doc.taxBreakup.cgst.rate}%)</Text>
              <Text>{money(doc.taxBreakup.cgst.amount)}</Text>
            </View>
          )}
          {doc.taxBreakup?.sgst?.amount > 0 && (
            <View style={styles.summaryRow}>
              <Text>SGST ({doc.taxBreakup.sgst.rate}%)</Text>
              <Text>{money(doc.taxBreakup.sgst.amount)}</Text>
            </View>
          )}
          {doc.taxBreakup?.igst?.amount > 0 && (
            <View style={styles.summaryRow}>
              <Text>IGST ({doc.taxBreakup.igst.rate}%)</Text>
              <Text>{money(doc.taxBreakup.igst.amount)}</Text>
            </View>
          )}
          {isVendor && doc.tdsAmount > 0 && (
            <View style={styles.summaryRow}>
              <Text>TDS ({doc.tdsPercentage}%)</Text>
              <Text>-{money(doc.tdsAmount)}</Text>
            </View>
          )}
          {isVendor && doc.totalAdvances > 0 && (
            <View style={styles.summaryRow}>
              <Text>Advances</Text>
              <Text>-{money(doc.totalAdvances)}</Text>
            </View>
          )}
          <View style={styles.totalRow}>
            <Text>{isVendor ? 'Net Payable' : 'Net Total'}</Text>
            <Text>{money(isVendor ? doc.netPayable : doc.netTotal)}</Text>
          </View>
        </View>
      </Page>

      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Annexure — Included Attendance Days ({logs.length})</Text>
        <Text style={styles.subtitle}>Reference: {docNo}</Text>

        <View style={[styles.table, { marginTop: 10 }]}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={[styles.cell, { width: '14%' }]}>Date</Text>
            <Text style={[styles.cell, { width: '14%' }]}>Slot</Text>
            <Text style={[styles.cell, { width: '16%' }]}>Vehicle</Text>
            <Text style={[styles.cell, { width: '14%' }]}>Status</Text>
            <Text style={[styles.cell, styles.right, { width: '11%' }]}>Start KM</Text>
            <Text style={[styles.cell, styles.right, { width: '11%' }]}>End KM</Text>
            <Text style={[styles.cell, styles.right, { width: '10%' }]}>Run KM</Text>
            <Text style={[styles.cell, styles.right, { width: '10%' }]}>Extra Hr</Text>
          </View>
          {logs.map((log, idx) => (
            <View key={idx} style={styles.tableRow}>
              <Text style={[styles.cell, { width: '14%' }]}>{log.dateKey}</Text>
              <Text style={[styles.cell, { width: '14%' }]}>
                {log.deploymentId?.deploymentCode || '-'}
              </Text>
              <Text style={[styles.cell, { width: '16%' }]}>
                {log.actualVehicleId?.vehicleNo || '-'}
              </Text>
              <Text style={[styles.cell, { width: '14%' }]}>{log.status}</Text>
              <Text style={[styles.cell, styles.right, { width: '11%' }]}>
                {log.startKm ?? '-'}
              </Text>
              <Text style={[styles.cell, styles.right, { width: '11%' }]}>{log.endKm ?? '-'}</Text>
              <Text style={[styles.cell, styles.right, { width: '10%' }]}>{log.totalKm || 0}</Text>
              <Text style={[styles.cell, styles.right, { width: '10%' }]}>
                {log.extraHours || 0}
              </Text>
            </View>
          ))}
        </View>

        {isVendor && (doc.recoveredAdvances || []).length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Recovered Advances Breakdown</Text>
            <View style={styles.table}>
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={[styles.cell, { width: '18%' }]}>Date</Text>
                <Text style={[styles.cell, { width: '22%' }]}>Vehicle No</Text>
                <Text style={[styles.cell, { width: '24%' }]}>Advance Type</Text>
                <Text style={[styles.cell, { width: '20%' }]}>Remarks</Text>
                <Text style={[styles.cell, styles.right, { width: '16%' }]}>Amount</Text>
              </View>
              {doc.recoveredAdvances.map((adv, idx) => (
                <View key={idx} style={styles.tableRow}>
                  <Text style={[styles.cell, { width: '18%' }]}>
                    {dayjs(adv.date).format('DD MMM YYYY')}
                  </Text>
                  <Text style={[styles.cell, { width: '22%' }]}>{adv.vehicleNo || '-'}</Text>
                  <Text style={[styles.cell, { width: '24%' }]}>{adv.advanceType}</Text>
                  <Text style={[styles.cell, { width: '20%' }]}>{adv.remarks || '-'}</Text>
                  <Text style={[styles.cell, styles.right, { width: '16%' }]}>
                    {money(adv.amount)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </Page>
    </Document>
  );
}
