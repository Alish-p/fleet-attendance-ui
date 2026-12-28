import dayjs from 'dayjs';
import { toast } from 'sonner';
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Select from '@mui/material/Select';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import { styled } from '@mui/material/styles';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import Typography from '@mui/material/Typography';
import LoadingButton from '@mui/lab/LoadingButton';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import InputAdornment from '@mui/material/InputAdornment';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { useBoolean } from 'src/hooks/use-boolean';

import axios, { endpoints } from 'src/utils/axios';
import { fNumber, fCurrency } from 'src/utils/format-number';
import { getTenantLogoUrl } from 'src/utils/tenant-branding';
import {
  fDate,
  formatStr,
  fDateRangeShortLabel,
  getCurrentFiscalYearShort,
} from 'src/utils/format-time';
import {
  selectBestSlabClient,
  computeSlabLineClient,
  computeTaxBreakupClient,
} from 'src/utils/slab';

import { DashboardContent } from 'src/layouts/dashboard';
import { useResourceList } from 'src/query/use-resource';
import {
  TAX_RATE_META,
  CUSTOMER_TAX_OPTIONS,
  TRANSPORTER_TAX_OPTIONS,
} from 'src/constants/billing';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { TableSkeleton } from 'src/components/table';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import {
  DATE_RANGE_PRESETS,
  CustomDateRangePicker,
} from 'src/components/custom-date-range-picker';

import { useTenantContext } from 'src/auth/tenant';

// ----------------------------------------------------------------------

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  '& td': { borderBottom: 'none', paddingTop: theme.spacing(1), paddingBottom: theme.spacing(1) },
}));

const StyledTableCell = styled(TableCell)(() => ({
  fontWeight: 'bold',
}));

const getTaxColor = (taxType) => {
  if (taxType === 'EXEMPT_0') return 'default';
  if (String(taxType).startsWith('RCM_')) return 'warning';
  return 'success';
};

const getTaxLabel = (taxType) => TAX_RATE_META[taxType]?.label || 'Exempt';

const formatSlabOption = (slab) =>
  `${slab.vehicleType} • ${slab.contractHours}h • ${slab.monthlyKm} km (${fCurrency(slab.baseRate)})`;

const buildFormulaTooltip = (calc, slab, line) => {
  if (!slab || !calc) return '';
  const parts = [
    line.billingBasis === 'prorata'
      ? `Base (Pro-rata ${line.billableDays}/${line.monthlyDays}d): ${fCurrency(calc.effectiveBaseRate)}`
      : `Base Rate: ${fCurrency(calc.effectiveBaseRate)}`,
  ];
  if (calc.extraKm > 0) {
    parts.push(`+ Extra KM: ${fNumber(calc.extraKm)} × ${fCurrency(slab.extraKmRate)} = ${fCurrency(calc.extraKmAmount)}`);
  }
  if (Number(line.extraHours) > 0) {
    parts.push(`+ Extra Hr: ${fNumber(line.extraHours)} × ${fCurrency(slab.extraHourRate)} = ${fCurrency(calc.extraHourAmount)}`);
  }
  if (Number(line.penaltyAmount) > 0) {
    parts.push(`- Penalty: ${fCurrency(line.penaltyAmount)}`);
  }
  parts.push(`= ${fCurrency(calc.lineTotal)}`);
  return parts.join('\n');
};

// ----------------------------------------------------------------------

/**
 * Shared Monthly Slab billing form matching Tranzit's invoice-create-view layout
 * for both Customer Invoices and Transporter Payments (powered by Attendance logs).
 */
export function MonthlySlabBillingForm({ mode = 'customer' }) {
  const isVendor = mode === 'transporter';
  const router = useRouter();
  const tenant = useTenantContext();

  const partyDialog = useBoolean();
  const contractDialog = useBoolean();
  const dateDialog = useBoolean();
  const issueDateDialog = useBoolean();
  const taxDialog = useBoolean();
  const tdsDialog = useBoolean();

  const defaultTenantTaxType = isVendor
    ? tenant?.config?.transporterPayment?.defaultTaxType || 'EXEMPT_0'
    : tenant?.config?.invoice?.defaultTaxType || 'FCM_18';

  const [partyId, setPartyId] = useState('');
  const [partySearch, setPartySearch] = useState('');
  const [contractId, setContractId] = useState('');
  const [billingStart, setBillingStart] = useState(dayjs().startOf('month'));
  const [billingEnd, setBillingEnd] = useState(dayjs().endOf('month'));
  const [issueDate, setIssueDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [taxType, setTaxType] = useState(defaultTenantTaxType);
  const [tempTaxType, setTempTaxType] = useState(defaultTenantTaxType);
  const [tdsPercentage, setTdsPercentage] = useState(
    tenant?.config?.transporterPayment?.defaultTdsPercentage ?? 1
  );
  const [tempTds, setTempTds] = useState(1);
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState([]);
  const [pendingAdvances, setPendingAdvances] = useState([]);
  const [additionalCharges, setAdditionalCharges] = useState([]);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [totalLoadedLogs, setTotalLoadedLogs] = useState(0);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: partiesData } = useResourceList(
    isVendor ? 'transporters' : 'customers',
    isVendor ? endpoints.transporters : endpoints.customers,
    { limit: 200 }
  );
  const { data: contractsData, isLoading: isLoadingContracts } = useResourceList(
    'contracts',
    endpoints.contracts,
    {
      partyType: isVendor ? 'transporter' : 'customer',
      status: 'active',
      limit: 200,
    }
  );

  const parties = useMemo(() => partiesData?.results || [], [partiesData]);
  const selectedParty = useMemo(
    () => parties.find((p) => p._id === partyId) || null,
    [parties, partyId]
  );

  const filteredParties = useMemo(() => {
    const q = partySearch.trim().toLowerCase();
    if (!q) return parties;
    return parties.filter((p) => {
      const name = (isVendor ? p.transportName : p.customerName) || '';
      const phone = p.cellNo || '';
      const gst = (isVendor ? p.gstNo : p.GSTNo) || '';
      return [name, phone, gst].some((field) => field.toLowerCase().includes(q));
    });
  }, [parties, partySearch, isVendor]);

  const partyContracts = useMemo(
    () =>
      (contractsData?.results || []).filter((c) => {
        const refId = isVendor
          ? c.transporterId?._id || c.transporterId
          : c.customerId?._id || c.customerId;
        return partyId && String(refId) === partyId;
      }),
    [contractsData, partyId, isVendor]
  );

  const selectedContract = useMemo(
    () => partyContracts.find((c) => c._id === contractId) || null,
    [partyContracts, contractId]
  );
  const slabs = useMemo(() => selectedContract?.slabs || [], [selectedContract]);

  // Auto-select first active contract when party changes
  useEffect(() => {
    if (!partyId || isLoadingContracts) return;
    const isCurrentValid = partyContracts.some((c) => c._id === contractId);
    if (!isCurrentValid) {
      setContractId(partyContracts[0]?._id || '');
    }
  }, [partyId, contractId, partyContracts, isLoadingContracts]);

  const startIso = billingStart ? billingStart.format('YYYY-MM-DD') : '';
  const endIso = billingEnd ? billingEnd.format('YYYY-MM-DD') : '';

  const loadSummary = useCallback(
    async ({ silent = false } = {}) => {
      if (!partyId || !startIso || !endIso) return;
      setIsLoadingSummary(true);
      try {
        const url = isVendor
          ? `${endpoints.transporterPayments}/monthly-slab-summary`
          : `${endpoints.invoices}/monthly-slab-summary`;
        const { data } = await axios.get(url, {
          params: {
            [isVendor ? 'transporterId' : 'customerId']: partyId,
            startDate: startIso,
            endDate: endIso,
            contractId: contractId || undefined,
          },
        });
        const activeSlabs = data.contract?.slabs || slabs;
        if (data.contract && !contractId) {
          setContractId(data.contract._id);
        }
        setPendingAdvances(data.pendingAdvances || []);
        setTotalLoadedLogs(data.totalLogs || 0);
        setHasLoadedOnce(true);
        setLines(
          (data.deployments || []).map((dep) => {
            const bestIdx = selectBestSlabClient({
              slabs: activeSlabs,
              vehicleType: dep.vehicleType,
              shiftHours: dep.contractHours,
              actualKm: dep.actualKm,
              extraHours: dep.extraHours,
              billableDays: dep.billableDays,
              billingBasis: dep.billingBasis,
            });
            const matchedSlab = bestIdx >= 0 ? activeSlabs[bestIdx] : null;
            return {
              ...dep,
              slabIndex: bestIdx >= 0 ? bestIdx : '',
              isManualSlab: false,
              ...(matchedSlab
                ? {
                    monthlyDays: matchedSlab.monthlyDays,
                    contractHours: matchedSlab.contractHours,
                    monthlyKm: matchedSlab.monthlyKm,
                    baseRate: matchedSlab.baseRate,
                    extraKmRate: matchedSlab.extraKmRate,
                    extraHourRate: matchedSlab.extraHourRate,
                  }
                : {}),
            };
          })
        );
        if (!silent) {
          toast.success(
            `Refreshed ${data.deployments?.length || 0} deployment(s) from ${data.totalLogs || 0} attendance log(s)`
          );
        }
      } catch (err) {
        toast.error(err?.message || 'Failed to load unbilled attendance');
      } finally {
        setIsLoadingSummary(false);
      }
    },
    [partyId, startIso, endIso, contractId, isVendor, slabs]
  );

  // Auto-load attendance whenever party or billing period changes
  useEffect(() => {
    if (!partyId || !startIso || !endIso) return;
    loadSummary({ silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partyId, startIso, endIso]);

  const handleSelectParty = (party) => {
    setPartyId(party._id);
    setContractId('');
    setLines([]);
    setPendingAdvances([]);
    setHasLoadedOnce(false);
    setTotalLoadedLogs(0);
    setTaxType(party.taxType || defaultTenantTaxType);
    if (isVendor) {
      setTdsPercentage(party.tdsPercentage ?? tenant?.config?.transporterPayment?.defaultTdsPercentage ?? 1);
    }
    setPartySearch('');
    partyDialog.onFalse();
  };

  const handleContractSelect = (nextContractId) => {
    setContractId(nextContractId);
    const nextContract = partyContracts.find((c) => c._id === nextContractId);
    const nextSlabs = nextContract?.slabs || [];
    setLines((prev) =>
      prev.map((line) => {
        const bestIdx = selectBestSlabClient({
          slabs: nextSlabs,
          vehicleType: line.vehicleType,
          shiftHours: line.contractHours,
          actualKm: line.actualKm,
          extraHours: line.extraHours,
          billableDays: line.billableDays,
          billingBasis: nextContract?.billingBasis || line.billingBasis,
        });
        const slab = bestIdx >= 0 ? nextSlabs[bestIdx] : null;
        return {
          ...line,
          billingBasis: nextContract?.billingBasis || line.billingBasis,
          slabIndex: bestIdx >= 0 ? bestIdx : '',
          isManualSlab: false,
          ...(slab
            ? {
                monthlyDays: slab.monthlyDays,
                contractHours: slab.contractHours,
                monthlyKm: slab.monthlyKm,
                baseRate: slab.baseRate,
                extraKmRate: slab.extraKmRate,
                extraHourRate: slab.extraHourRate,
              }
            : {}),
        };
      })
    );
    contractDialog.onFalse();
  };

  const handleManualSlabChange = (idx, slabIdx) => {
    const slab = slabs[Number(slabIdx)];
    if (!slab) return;
    setLines((prev) =>
      prev.map((line, i) =>
        i === idx
          ? {
              ...line,
              slabIndex: Number(slabIdx),
              isManualSlab: true,
              monthlyDays: slab.monthlyDays,
              contractHours: slab.contractHours,
              monthlyKm: slab.monthlyKm,
              baseRate: slab.baseRate,
              extraKmRate: slab.extraKmRate,
              extraHourRate: slab.extraHourRate,
            }
          : line
      )
    );
  };

  const handleResetToAutoSlab = (idx) => {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const bestIdx = selectBestSlabClient({
          slabs,
          vehicleType: line.vehicleType,
          shiftHours: line.contractHours,
          actualKm: line.actualKm,
          extraHours: line.extraHours,
          billableDays: line.billableDays,
          billingBasis: line.billingBasis,
        });
        const slab = bestIdx >= 0 ? slabs[bestIdx] : null;
        return {
          ...line,
          slabIndex: bestIdx >= 0 ? bestIdx : '',
          isManualSlab: false,
          ...(slab
            ? {
                monthlyDays: slab.monthlyDays,
                contractHours: slab.contractHours,
                monthlyKm: slab.monthlyKm,
                baseRate: slab.baseRate,
                extraKmRate: slab.extraKmRate,
                extraHourRate: slab.extraHourRate,
              }
            : {}),
        };
      })
    );
  };

  const handleUsageChange = (idx, field, rawValue) => {
    const nextVal = rawValue === '' ? 0 : Number(rawValue);
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const updated = { ...line, [field]: nextVal };
        if (updated.isManualSlab || slabs.length === 0) return updated;

        const bestIdx = selectBestSlabClient({
          slabs,
          vehicleType: updated.vehicleType,
          shiftHours: updated.contractHours,
          actualKm: updated.actualKm,
          extraHours: updated.extraHours,
          billableDays: updated.billableDays,
          billingBasis: updated.billingBasis,
        });
        const slab = bestIdx >= 0 ? slabs[bestIdx] : null;
        return {
          ...updated,
          slabIndex: bestIdx >= 0 ? bestIdx : '',
          ...(slab
            ? {
                monthlyDays: slab.monthlyDays,
                contractHours: slab.contractHours,
                monthlyKm: slab.monthlyKm,
                baseRate: slab.baseRate,
                extraKmRate: slab.extraKmRate,
                extraHourRate: slab.extraHourRate,
              }
            : {}),
        };
      })
    );
  };

  const computedLines = useMemo(
    () =>
      lines.map((line) => ({
        ...line,
        slab: line.slabIndex !== '' ? slabs[Number(line.slabIndex)] || null : null,
        calc: computeSlabLineClient(line),
      })),
    [lines, slabs]
  );

  const subtotalBeforeTax = computedLines.reduce((acc, row) => acc + row.calc.lineTotal, 0);
  const additionalChargesTotal = additionalCharges.reduce(
    (acc, ch) => acc + (Number(ch.amount) || 0),
    0
  );
  const totalAdvances = pendingAdvances.reduce((acc, a) => acc + (Number(a.amount) || 0), 0);

  const taxMeta = TAX_RATE_META[taxType] || TAX_RATE_META.EXEMPT_0;
  const isRcm = taxMeta.mechanism === 'rcm';
  const isExempt = taxMeta.mechanism === 'exempt';

  const taxableBase = isVendor
    ? subtotalBeforeTax
    : Math.max(0, subtotalBeforeTax + additionalChargesTotal);

  const taxBreakup = computeTaxBreakupClient({
    taxableAmount: taxableBase,
    taxMeta,
    tenantState: tenant?.legalInfo?.registeredState || tenant?.address?.state,
    partyState: selectedParty?.state,
  });

  const tdsAmount = isVendor
    ? Math.round(((subtotalBeforeTax * Math.max(0, Number(tdsPercentage) || 0)) / 100) * 100) / 100
    : 0;

  const netTotal = isVendor
    ? subtotalBeforeTax + taxBreakup.payableTax + additionalChargesTotal - tdsAmount - totalAdvances
    : taxableBase + taxBreakup.payableTax;

  const partyGst = isVendor ? selectedParty?.gstNo : selectedParty?.GSTNo;
  const partyName = isVendor ? selectedParty?.transportName : selectedParty?.customerName;

  const nextDocNumber = useMemo(() => {
    if (isVendor) return 'TPR - XXX';
    if (!selectedParty) return 'INV - XXX';
    const fy = getCurrentFiscalYearShort();
    const serial = selectedParty.currentInvoiceSerialNumber || 1;
    return `${selectedParty.invoicePrefix || 'INV'}/${fy}/${serial}${selectedParty.invoiceSuffix || ''}`;
  }, [isVendor, selectedParty]);

  const advanceTooltip = pendingAdvances
    .map(
      (a) =>
        `${a.vehicleNo || 'Fleet'} • ${a.advanceType}: ${fCurrency(a.amount)} (${dayjs(a.date).format('DD MMM')})${a.remarks ? ` — ${a.remarks}` : ''}`
    )
    .join('\n');

  const isDateRangeInvalid = Boolean(
    billingStart && billingEnd && billingEnd.isBefore(billingStart, 'day')
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!partyId) {
      toast.error(`Select a ${isVendor ? 'transporter' : 'customer'}`);
      return;
    }
    if (lines.length === 0) {
      toast.error('No attendance deployment lines to bill');
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = isVendor
        ? `${endpoints.transporterPayments}/monthly-slab`
        : `${endpoints.invoices}/monthly-slab`;

      const { data } = await axios.post(endpoint, {
        [isVendor ? 'transporterId' : 'customerId']: partyId,
        contractId: contractId || null,
        billingPeriod: { startDate: startIso, endDate: endIso },
        issueDate,
        taxType,
        ...(isVendor ? { tdsPercentage: Number(tdsPercentage) || 0 } : {}),
        lines: computedLines.map((l) => ({
          deploymentId: l.deploymentId,
          deploymentCode: l.deploymentCode,
          vehicleId: l.vehicleId,
          vehicleNo: l.vehicleNo,
          vehicleType: l.vehicleType,
          billingBasis: l.billingBasis,
          monthlyDays: l.monthlyDays,
          billableDays: l.billableDays,
          contractHours: l.contractHours,
          monthlyKm: l.monthlyKm,
          baseRate: l.baseRate,
          extraKmRate: l.extraKmRate,
          extraHourRate: l.extraHourRate,
          actualKm: Number(l.actualKm) || 0,
          loggedHours: Number(l.loggedHours) || 0,
          extraHours: Number(l.extraHours) || 0,
          penaltyAmount: Number(l.penaltyAmount) || 0,
          attendanceLogIds: l.attendanceLogIds || [],
          remarks: l.remarks || '',
        })),
        ...(isVendor ? { advanceIds: pendingAdvances.map((a) => a.advanceId) } : {}),
        additionalCharges: additionalCharges.filter((c) => c.label.trim() && Number(c.amount) !== 0),
        notes,
      });

      toast.success(isVendor ? 'Transporter payment created' : 'Invoice created');
      router.push(
        isVendor
          ? paths.dashboard.transporterPayment.details(data._id)
          : paths.dashboard.invoice.details(data._id)
      );
    } catch (err) {
      toast.error(err?.message || 'Failed to save');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={isVendor ? 'Create Transporter Payment' : 'Create Invoice'}
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          {
            name: isVendor ? 'Transporter Payment' : 'Invoice',
            href: isVendor ? paths.dashboard.transporterPayment.root : paths.dashboard.invoice.root,
          },
          { name: 'Create' },
        ]}
        sx={{ mb: { xs: 3, md: 4 } }}
      />

      <Box component="form" onSubmit={handleSubmit}>
        <Card sx={{ p: 3 }}>
          {/* Header — matches Tranzit invoice-form.jsx */}
          <Box
            rowGap={3}
            display="grid"
            alignItems="center"
            gridTemplateColumns={{ xs: '1fr', sm: '1fr auto' }}
            sx={{ mb: 3 }}
          >
            <Box
              component="img"
              alt="logo"
              src={getTenantLogoUrl(tenant)}
              sx={{
                width: 60,
                height: 60,
                bgcolor: 'background.neutral',
                borderRadius: '10px',
                objectFit: 'contain',
              }}
            />
            <Stack spacing={1} alignItems={{ xs: 'flex-start', md: 'flex-end' }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Label variant="soft" color="info">
                  Monthly Slab
                </Label>
                <Label variant="soft" color="warning">
                  Draft
                </Label>
              </Stack>
              <Typography variant="h6">{nextDocNumber}</Typography>
            </Stack>
          </Box>

          {/* From / To */}
          <Stack
            spacing={{ xs: 3, md: 5 }}
            direction={{ xs: 'column', md: 'row' }}
            divider={<Divider flexItem orientation="vertical" sx={{ borderStyle: 'dashed' }} />}
          >
            <Stack sx={{ width: 1 }}>
              <Typography variant="h6" sx={{ color: 'text.disabled', mb: 1 }}>
                From:
              </Typography>
              <Stack spacing={0.75}>
                <Typography variant="subtitle2">{tenant?.name}</Typography>
                {tenant?.address?.line1 && (
                  <Typography variant="body2">{tenant.address.line1}</Typography>
                )}
                {tenant?.address?.line2 && (
                  <Typography variant="body2">{tenant.address.line2}</Typography>
                )}
                {tenant?.address?.state && (
                  <Typography variant="body2">{tenant.address.state}</Typography>
                )}
                {tenant?.contactDetails?.phone && (
                  <Typography variant="body2">Phone: {tenant.contactDetails.phone}</Typography>
                )}
              </Stack>
            </Stack>

            <Stack sx={{ width: 1 }}>
              <Stack direction="row" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="h6" sx={{ color: 'text.disabled', flexGrow: 1 }}>
                  To:
                </Typography>
                <IconButton
                  aria-label={isVendor ? 'Select transporter' : 'Select customer'}
                  onClick={partyDialog.onTrue}
                >
                  <Iconify
                    icon={selectedParty ? 'solar:pen-bold' : 'mingcute:add-line'}
                    sx={{ color: 'success.main' }}
                  />
                </IconButton>
              </Stack>

              {selectedParty ? (
                <Stack spacing={1}>
                  <Typography variant="subtitle2">{partyName}</Typography>
                  {selectedParty.address && (
                    <Typography variant="body2">{selectedParty.address}</Typography>
                  )}
                  {selectedParty.state && (
                    <Typography variant="body2">{selectedParty.state}</Typography>
                  )}
                  {selectedParty.cellNo && (
                    <Typography variant="body2">{selectedParty.cellNo}</Typography>
                  )}
                  {partyGst && (
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      GSTIN: {partyGst}
                    </Typography>
                  )}

                  <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      Tax Type:
                    </Typography>
                    <Label variant="soft" color={getTaxColor(taxType)}>
                      {getTaxLabel(taxType)}
                    </Label>
                    <Tooltip title="Edit Tax Type">
                      <IconButton
                        size="small"
                        aria-label="Edit tax type"
                        onClick={() => {
                          setTempTaxType(taxType);
                          taxDialog.onTrue();
                        }}
                      >
                        <Iconify icon="solar:pen-bold" width={16} sx={{ color: 'success.main' }} />
                      </IconButton>
                    </Tooltip>
                    {isVendor && (
                      <>
                        <Typography variant="caption" sx={{ color: 'text.secondary', ml: 1 }}>
                          TDS:
                        </Typography>
                        <Label variant="soft" color="default">
                          {tdsPercentage}%
                        </Label>
                        <Tooltip title="Edit TDS %">
                          <IconButton
                            size="small"
                            aria-label="Edit TDS percentage"
                            onClick={() => {
                              setTempTds(tdsPercentage);
                              tdsDialog.onTrue();
                            }}
                          >
                            <Iconify
                              icon="solar:pen-bold"
                              width={16}
                              sx={{ color: 'success.main' }}
                            />
                          </IconButton>
                        </Tooltip>
                      </>
                    )}
                  </Stack>

                  <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      Contract:
                    </Typography>
                    {selectedContract ? (
                      <Label variant="soft" color="primary">
                        {selectedContract.contractNo}
                        {selectedContract.title ? ` — ${selectedContract.title}` : ''}
                      </Label>
                    ) : (
                      <Typography variant="caption" sx={{ color: 'error.main' }}>
                        {isLoadingContracts ? 'Loading...' : 'No active contract'}
                      </Typography>
                    )}
                    <Tooltip title={selectedContract ? 'Change Contract' : 'Select Contract'}>
                      <IconButton
                        size="small"
                        aria-label="Change billing contract"
                        onClick={contractDialog.onTrue}
                      >
                        <Iconify icon="solar:pen-bold" width={16} sx={{ color: 'success.main' }} />
                      </IconButton>
                    </Tooltip>
                    {selectedContract && (
                      <Link
                        component={RouterLink}
                        to={paths.dashboard.contract.edit(selectedContract._id)}
                        variant="caption"
                        sx={{ ml: 0.5 }}
                      >
                        Edit Rates
                      </Link>
                    )}
                  </Stack>

                  {!partyGst && !isExempt && (
                    <Typography
                      variant="caption"
                      sx={{
                        color: 'warning.main',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.5,
                      }}
                    >
                      <Iconify icon="eva:alert-triangle-fill" width={14} />
                      {isVendor ? 'Transporter' : 'Customer'} has no GSTIN on file
                    </Typography>
                  )}
                </Stack>
              ) : (
                <Typography variant="caption" sx={{ color: 'error.main' }}>
                  Select a {isVendor ? 'transporter' : 'customer'}
                </Typography>
              )}
            </Stack>
          </Stack>

          {/* Billing Period / Issue Date */}
          <Stack
            mt={5}
            spacing={{ xs: 3, md: 5 }}
            direction={{ xs: 'column', md: 'row' }}
            divider={<Divider flexItem orientation="vertical" sx={{ borderStyle: 'dashed' }} />}
          >
            <Stack sx={{ width: 1 }}>
              <Stack direction="row" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="h6" sx={{ color: 'text.disabled', flexGrow: 1 }}>
                  Billing Period:
                </Typography>
                <IconButton aria-label="Select billing period" onClick={dateDialog.onTrue}>
                  <Iconify icon="mingcute:calendar-line" sx={{ color: 'success.main' }} />
                </IconButton>
              </Stack>
              <Typography variant="body2">
                {fDateRangeShortLabel(billingStart, billingEnd)}
              </Typography>
            </Stack>

            <Stack sx={{ width: 1 }}>
              <Stack direction="row" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="h6" sx={{ color: 'text.disabled', flexGrow: 1 }}>
                  Issue Date:
                </Typography>
                <IconButton aria-label="Select issue date" onClick={issueDateDialog.onTrue}>
                  <Iconify icon="solar:pen-bold" sx={{ color: 'success.main' }} />
                </IconButton>
              </Stack>
              <Typography variant="body2">{fDate(issueDate)}</Typography>
            </Stack>
          </Stack>

          {/* Missing contract alert */}
          {selectedParty && !isLoadingContracts && !selectedContract && (
            <Alert
              severity="warning"
              variant="outlined"
              sx={{ mt: 3 }}
              action={
                <Button
                  component={RouterLink}
                  href={paths.dashboard.contract.new}
                  color="inherit"
                  size="small"
                >
                  Create Contract
                </Button>
              }
            >
              No active monthly slab contract found for {partyName}. Create one to auto-select
              slabs and rates.
            </Alert>
          )}

          {/* Loaded attendance summary bar */}
          {selectedParty && hasLoadedOnce && (
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              justifyContent="space-between"
              spacing={1}
              sx={{ mt: 3 }}
            >
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {totalLoadedLogs > 0
                  ? `Loaded ${lines.length} deployment(s) from ${totalLoadedLogs} unbilled attendance log(s) in this period. Adjust KM/hours or override any slab below.`
                  : 'No unbilled attendance logs found for this party and period.'}
              </Typography>
              <Button
                size="small"
                variant="text"
                disabled={isLoadingSummary}
                startIcon={<Iconify icon="eva:refresh-fill" />}
                onClick={() => loadSummary({ silent: false })}
              >
                Refresh from Attendance
              </Button>
            </Stack>
          )}

          {/* Slab Line Items Table */}
          <TableContainer sx={{ overflowX: 'auto', mt: 2 }}>
            <Table sx={{ minWidth: 1020 }}>
              <TableHead>
                <TableRow>
                  <StyledTableCell width={40}>#</StyledTableCell>
                  <StyledTableCell sx={{ minWidth: 165 }}>Vehicle</StyledTableCell>
                  <StyledTableCell sx={{ minWidth: 250 }}>Contract Slab</StyledTableCell>
                  <StyledTableCell align="right" sx={{ width: 110 }}>
                    Total KM
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ width: 105 }}>
                    Extra Hrs
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ width: 95 }}>
                    Penalty
                  </StyledTableCell>
                  <StyledTableCell align="right">Base Rate</StyledTableCell>
                  <StyledTableCell align="right">Extra KM</StyledTableCell>
                  <StyledTableCell align="right">Extra Hr</StyledTableCell>
                  <StyledTableCell align="right">Amount</StyledTableCell>
                  <StyledTableCell width={44} />
                </TableRow>
              </TableHead>

              {isLoadingSummary ? (
                <TableSkeleton />
              ) : (
                <TableBody>
                  {computedLines.map((line, idx) => {
                    const isManual = Boolean(line.isManualSlab);
                    const { calc, slab } = line;

                    return (
                      <TableRow key={line.deploymentId || idx}>
                        <TableCell sx={{ verticalAlign: 'top', pt: 2 }}>{idx + 1}</TableCell>

                        <TableCell sx={{ verticalAlign: 'top' }}>
                          <Typography variant="subtitle2">
                            {line.vehicleNo || line.deploymentCode}
                          </Typography>
                          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.5 }}>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                              {line.deploymentCode} • {line.vehicleType}
                            </Typography>
                            <Label variant="soft" color="default" sx={{ height: 18, fontSize: 10 }}>
                              {line.logCount} day{line.logCount === 1 ? '' : 's'}
                            </Label>
                            {line.missingKmCount > 0 && (
                              <Tooltip
                                title={`${line.missingKmCount} day(s) missing start/end KM — verify Total KM`}
                              >
                                <Box
                                  component="span"
                                  sx={{ display: 'inline-flex', color: 'warning.main' }}
                                >
                                  <Iconify icon="eva:alert-triangle-fill" width={14} />
                                </Box>
                              </Tooltip>
                            )}
                          </Stack>
                        </TableCell>

                        <TableCell sx={{ verticalAlign: 'top' }}>
                          <FormControl fullWidth size="small">
                            <Select
                              displayEmpty
                              value={line.slabIndex ?? ''}
                              disabled={!selectedContract || slabs.length === 0}
                              onChange={(e) => handleManualSlabChange(idx, e.target.value)}
                            >
                              <MenuItem value="">
                                <em>Select slab</em>
                              </MenuItem>
                              {slabs.map((s, sIdx) => (
                                <MenuItem
                                  key={`${s.vehicleType}-${s.contractHours}-${s.monthlyKm}-${sIdx}`}
                                  value={sIdx}
                                >
                                  {formatSlabOption(s)}
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>

                          {slab && (
                            <Stack
                              direction="row"
                              spacing={0.75}
                              alignItems="center"
                              sx={{ mt: 0.5 }}
                            >
                              <Label
                                variant="soft"
                                color={isManual ? 'warning' : 'success'}
                                sx={{ height: 18, fontSize: 10 }}
                              >
                                {isManual ? 'Manual override' : 'Auto selected'}
                              </Label>
                              {isManual && (
                                <Link
                                  component="button"
                                  type="button"
                                  variant="caption"
                                  onClick={() => handleResetToAutoSlab(idx)}
                                >
                                  Reset to Auto
                                </Link>
                              )}
                            </Stack>
                          )}
                        </TableCell>

                        <TableCell align="right" sx={{ verticalAlign: 'top' }}>
                          <TextField
                            size="small"
                            type="number"
                            value={line.actualKm ?? 0}
                            onChange={(e) => handleUsageChange(idx, 'actualKm', e.target.value)}
                            inputProps={{ min: 0, step: 'any' }}
                            sx={{ width: 96 }}
                          />
                        </TableCell>

                        <TableCell align="right" sx={{ verticalAlign: 'top' }}>
                          <TextField
                            size="small"
                            type="number"
                            value={line.extraHours ?? 0}
                            onChange={(e) => handleUsageChange(idx, 'extraHours', e.target.value)}
                            inputProps={{ min: 0, step: 'any' }}
                            sx={{ width: 84 }}
                          />
                          {line.loggedHours > 0 && (
                            <Typography
                              variant="caption"
                              sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}
                            >
                              Logged: {fNumber(line.loggedHours)}h
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell align="right" sx={{ verticalAlign: 'top' }}>
                          <TextField
                            size="small"
                            type="number"
                            value={line.penaltyAmount ?? 0}
                            onChange={(e) =>
                              handleUsageChange(idx, 'penaltyAmount', e.target.value)
                            }
                            inputProps={{ min: 0, step: 'any' }}
                            sx={{ width: 84 }}
                          />
                        </TableCell>

                        <TableCell
                          align="right"
                          sx={{ verticalAlign: 'top', pt: 2, whiteSpace: 'nowrap' }}
                        >
                          {slab ? fCurrency(calc.effectiveBaseRate) : '-'}
                        </TableCell>

                        <TableCell
                          align="right"
                          sx={{ verticalAlign: 'top', pt: 2, whiteSpace: 'nowrap' }}
                        >
                          {slab && calc.extraKm > 0 ? (
                            <Stack alignItems="flex-end">
                              <Typography variant="body2">
                                {fCurrency(calc.extraKmAmount)}
                              </Typography>
                              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                {fNumber(calc.extraKm)} × {fCurrency(slab.extraKmRate)}
                              </Typography>
                            </Stack>
                          ) : (
                            '-'
                          )}
                        </TableCell>

                        <TableCell
                          align="right"
                          sx={{ verticalAlign: 'top', pt: 2, whiteSpace: 'nowrap' }}
                        >
                          {slab && Number(line.extraHours) > 0 ? (
                            <Stack alignItems="flex-end">
                              <Typography variant="body2">
                                {fCurrency(calc.extraHourAmount)}
                              </Typography>
                              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                {fNumber(line.extraHours)} × {fCurrency(slab.extraHourRate)}
                              </Typography>
                            </Stack>
                          ) : (
                            '-'
                          )}
                        </TableCell>

                        <TableCell
                          align="right"
                          sx={{ verticalAlign: 'top', pt: 2, whiteSpace: 'nowrap' }}
                        >
                          <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="flex-end"
                            spacing={0.5}
                          >
                            <Tooltip
                              title={
                                <Box sx={{ whiteSpace: 'pre-line' }}>
                                  {buildFormulaTooltip(calc, slab, line)}
                                </Box>
                              }
                              arrow
                              placement="top"
                            >
                              <Box component="span" sx={{ display: 'inline-flex', cursor: 'help' }}>
                                <Iconify
                                  icon="eva:info-outline"
                                  width={16}
                                  sx={{ color: 'text.disabled' }}
                                />
                              </Box>
                            </Tooltip>
                            <Typography variant="subtitle2">
                              {fCurrency(calc.lineTotal)}
                            </Typography>
                          </Stack>
                        </TableCell>

                        <TableCell align="right" sx={{ verticalAlign: 'top', pt: 1.5 }}>
                          <IconButton
                            size="small"
                            color="error"
                            aria-label={`Remove deployment row ${idx + 1}`}
                            onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            <Iconify icon="solar:trash-bin-trash-bold" width={16} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {/* Summary rows matching invoice-form.jsx */}
                  <StyledTableRow>
                    <TableCell colSpan={8} />
                    <StyledTableCell
                      sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}
                      align="right"
                    >
                      Subtotal
                    </StyledTableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                      {fCurrency(subtotalBeforeTax)}
                    </TableCell>
                    <TableCell />
                  </StyledTableRow>

                  {taxBreakup.cgst.amount > 0 && (
                    <StyledTableRow>
                      <TableCell colSpan={8} />
                      <StyledTableCell
                        sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}
                        align="right"
                      >
                        CGST ({taxBreakup.cgst.rate}%) {isRcm ? '(RCM)' : ''}
                      </StyledTableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        {fCurrency(taxBreakup.cgst.amount)}
                      </TableCell>
                      <TableCell />
                    </StyledTableRow>
                  )}

                  {taxBreakup.sgst.amount > 0 && (
                    <StyledTableRow>
                      <TableCell colSpan={8} />
                      <StyledTableCell
                        sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}
                        align="right"
                      >
                        SGST ({taxBreakup.sgst.rate}%) {isRcm ? '(RCM)' : ''}
                      </StyledTableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        {fCurrency(taxBreakup.sgst.amount)}
                      </TableCell>
                      <TableCell />
                    </StyledTableRow>
                  )}

                  {taxBreakup.igst.amount > 0 && (
                    <StyledTableRow>
                      <TableCell colSpan={8} />
                      <StyledTableCell
                        sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}
                        align="right"
                      >
                        IGST ({taxBreakup.igst.rate}%) {isRcm ? '(RCM)' : ''}
                      </StyledTableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        {fCurrency(taxBreakup.igst.amount)}
                      </TableCell>
                      <TableCell />
                    </StyledTableRow>
                  )}

                  {isVendor && tdsAmount > 0 && (
                    <StyledTableRow>
                      <TableCell colSpan={8} />
                      <StyledTableCell
                        sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}
                        align="right"
                      >
                        TDS ({tdsPercentage}%)
                      </StyledTableCell>
                      <TableCell align="right" sx={{ color: 'error.main', whiteSpace: 'nowrap' }}>
                        -{fCurrency(tdsAmount)}
                      </TableCell>
                      <TableCell />
                    </StyledTableRow>
                  )}

                  {isVendor && totalAdvances > 0 && (
                    <StyledTableRow>
                      <TableCell colSpan={8} />
                      <StyledTableCell
                        sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}
                        align="right"
                      >
                        <Tooltip
                          title={<Box sx={{ whiteSpace: 'pre-line' }}>{advanceTooltip}</Box>}
                          arrow
                        >
                          <Stack
                            direction="row"
                            spacing={0.5}
                            alignItems="center"
                            justifyContent="flex-end"
                            sx={{ cursor: 'help' }}
                          >
                            <span>Advances</span>
                            <Iconify icon="eva:info-outline" width={15} />
                          </Stack>
                        </Tooltip>
                      </StyledTableCell>
                      <TableCell align="right" sx={{ color: 'error.main', whiteSpace: 'nowrap' }}>
                        -{fCurrency(totalAdvances)}
                      </TableCell>
                      <TableCell />
                    </StyledTableRow>
                  )}

                  {additionalCharges.map((chg, idx) => (
                    <StyledTableRow key={idx}>
                      <TableCell colSpan={7} />
                      <TableCell colSpan={2} align="right">
                        <TextField
                          size="small"
                          label="Label"
                          placeholder="Toll, Parking, Deduction..."
                          variant="filled"
                          value={chg.label}
                          onChange={(e) =>
                            setAdditionalCharges((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, label: e.target.value } : c))
                            )
                          }
                          sx={{ width: 195 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <TextField
                          size="small"
                          label="Amount"
                          type="number"
                          placeholder="+100, -200"
                          variant="filled"
                          value={chg.amount}
                          onChange={(e) =>
                            setAdditionalCharges((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, amount: e.target.value } : c))
                            )
                          }
                          inputProps={{ step: 'any' }}
                          sx={{ width: 115 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          color="error"
                          aria-label={`Remove extra charge ${idx + 1}`}
                          onClick={() =>
                            setAdditionalCharges((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Iconify icon="solar:trash-bin-trash-bold" width={16} />
                        </IconButton>
                      </TableCell>
                    </StyledTableRow>
                  ))}

                  <StyledTableRow>
                    <TableCell colSpan={11}>
                      <Button
                        size="small"
                        color="primary"
                        startIcon={<Iconify icon="mingcute:add-line" />}
                        onClick={() =>
                          setAdditionalCharges((prev) => [...prev, { label: '', amount: '' }])
                        }
                      >
                        Add Extra Payment
                      </Button>
                    </TableCell>
                  </StyledTableRow>

                  <StyledTableRow>
                    <TableCell colSpan={8} />
                    <StyledTableCell
                      sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}
                      align="right"
                    >
                      {isVendor ? 'Net Payable' : 'Net Total'}
                    </StyledTableCell>
                    <TableCell
                      align="right"
                      sx={{ color: 'error.main', whiteSpace: 'nowrap', fontWeight: 700 }}
                    >
                      {fCurrency(netTotal)}
                    </TableCell>
                    <TableCell />
                  </StyledTableRow>
                </TableBody>
              )}
            </Table>
          </TableContainer>

          <Box sx={{ mt: 3 }}>
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Notes (Optional)"
              placeholder={
                isVendor
                  ? 'Optional remarks shown on the transporter payment advice'
                  : 'Optional remarks shown on the invoice'
              }
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Box>
        </Card>

        <Stack direction="row" justifyContent="flex-end" spacing={2} mt={2}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() =>
              router.push(
                isVendor
                  ? paths.dashboard.transporterPayment.root
                  : paths.dashboard.invoice.root
              )
            }
          >
            Cancel
          </Button>
          <LoadingButton type="submit" variant="contained" loading={isSubmitting}>
            {isVendor ? 'Create Payment' : 'Create Invoice'}
          </LoadingButton>
        </Stack>
      </Box>

      {/* Party Picker Dialog */}
      <Dialog open={partyDialog.value} onClose={partyDialog.onFalse} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ pb: 1.5 }}>
          Select {isVendor ? 'Transporter' : 'Customer'}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            size="small"
            placeholder="Search name, phone, or GSTIN..."
            value={partySearch}
            onChange={(e) => setPartySearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                </InputAdornment>
              ),
            }}
            sx={{ mt: 0.5, mb: 2 }}
          />
          <Stack spacing={1} sx={{ maxHeight: 360, overflowY: 'auto' }}>
            {filteredParties.map((party) => {
              const name = isVendor ? party.transportName : party.customerName;
              const isSelected = party._id === partyId;
              return (
                <Card
                  key={party._id}
                  variant="outlined"
                  onClick={() => handleSelectParty(party)}
                  sx={{
                    p: 1.5,
                    cursor: 'pointer',
                    borderColor: isSelected ? 'primary.main' : 'divider',
                    bgcolor: isSelected ? 'action.selected' : 'background.paper',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Typography variant="subtitle2">{name}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {[party.city, party.state, party.cellNo].filter(Boolean).join(' • ')}
                  </Typography>
                </Card>
              );
            })}
            {filteredParties.length === 0 && (
              <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 3 }}>
                No matches found
              </Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={partyDialog.onFalse}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Billing Period Range Picker */}
      <CustomDateRangePicker
        variant="calendar"
        presets={DATE_RANGE_PRESETS}
        open={dateDialog.value}
        onClose={dateDialog.onFalse}
        error={isDateRangeInvalid}
        startDate={billingStart}
        endDate={billingEnd}
        onChangeStartDate={(d) => setBillingStart(d)}
        onChangeEndDate={(d) => setBillingEnd(d)}
        onApplyRange={(start, end) => {
          setBillingStart(start);
          setBillingEnd(end);
        }}
      />

      {/* Issue Date Dialog */}
      <Dialog open={issueDateDialog.value} onClose={issueDateDialog.onFalse} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ pb: 2 }}>Select Issue Date</DialogTitle>
        <DialogContent>
          <DatePicker
            label="Issue Date"
            format={formatStr.split.date}
            value={issueDate ? dayjs(issueDate) : null}
            onChange={(newValue) => {
              if (newValue && newValue.isValid()) {
                setIssueDate(newValue.format('YYYY-MM-DD'));
              }
            }}
            slotProps={{ textField: { fullWidth: true, sx: { mt: 1 } } }}
          />
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={issueDateDialog.onFalse}>
            Cancel
          </Button>
          <Button variant="contained" onClick={issueDateDialog.onFalse}>
            Apply
          </Button>
        </DialogActions>
      </Dialog>

      {/* Tax Type Dialog */}
      <Dialog open={taxDialog.value} onClose={taxDialog.onFalse} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ pb: 2 }}>Edit Tax Type</DialogTitle>
        <DialogContent>
          <FormControl fullWidth size="small" sx={{ mt: 1 }}>
            <InputLabel id="tax-type-dialog-label">Tax Type</InputLabel>
            <Select
              labelId="tax-type-dialog-label"
              label="Tax Type"
              value={tempTaxType}
              onChange={(e) => setTempTaxType(e.target.value)}
              renderValue={(selected) => (
                <Label variant="soft" color={getTaxColor(selected)}>
                  {getTaxLabel(selected)}
                </Label>
              )}
            >
              {(isVendor ? TRANSPORTER_TAX_OPTIONS : CUSTOMER_TAX_OPTIONS).map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  <Label variant="soft" color={getTaxColor(opt.value)}>
                    {opt.label}
                  </Label>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={taxDialog.onFalse}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              setTaxType(tempTaxType);
              taxDialog.onFalse();
            }}
          >
            Apply
          </Button>
        </DialogActions>
      </Dialog>

      {/* TDS Dialog (Transporter Payments) */}
      {isVendor && (
        <Dialog open={tdsDialog.value} onClose={tdsDialog.onFalse} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ pb: 2 }}>Edit TDS %</DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              size="small"
              type="number"
              label="TDS Percentage"
              value={tempTds}
              onChange={(e) => setTempTds(e.target.value)}
              inputProps={{ min: 0, max: 100, step: 'any' }}
              sx={{ mt: 1 }}
            />
          </DialogContent>
          <DialogActions>
            <Button variant="outlined" color="inherit" onClick={tdsDialog.onFalse}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={() => {
                setTdsPercentage(Number(tempTds) || 0);
                tdsDialog.onFalse();
              }}
            >
              Apply
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {/* Contract Picker Dialog */}
      <Dialog open={contractDialog.value} onClose={contractDialog.onFalse} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ pb: 2 }}>Select Billing Contract</DialogTitle>
        <DialogContent>
          {partyContracts.length === 0 ? (
            <Alert severity="info" variant="outlined" sx={{ mt: 1 }}>
              No active contracts for this {isVendor ? 'transporter' : 'customer'}. Create one under
              Billing → Contracts.
            </Alert>
          ) : (
            <Stack spacing={1.5} sx={{ pt: 1 }}>
              {partyContracts.map((contract) => {
                const isSelected = contract._id === contractId;
                return (
                  <Card
                    key={contract._id}
                    variant="outlined"
                    onClick={() => handleContractSelect(contract._id)}
                    sx={{
                      p: 2,
                      cursor: 'pointer',
                      borderColor: isSelected ? 'primary.main' : 'divider',
                      bgcolor: isSelected ? 'action.selected' : 'background.paper',
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Box>
                        <Typography variant="subtitle2">
                          {contract.contractNo}
                          {contract.title ? ` — ${contract.title}` : ''}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {fDate(contract.effectiveFrom)} – {fDate(contract.effectiveTo)} •{' '}
                          {contract.slabs?.length || 0} slab
                          {(contract.slabs?.length || 0) === 1 ? '' : 's'}
                          {contract.city ? ` • ${contract.city}` : ''}
                        </Typography>
                      </Box>
                      {isSelected && (
                        <Label variant="soft" color="primary">
                          Selected
                        </Label>
                      )}
                    </Stack>
                  </Card>
                );
              })}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            component={RouterLink}
            href={paths.dashboard.contract.new}
            color="primary"
            startIcon={<Iconify icon="mingcute:add-line" />}
            sx={{ mr: 'auto' }}
          >
            New Contract
          </Button>
          <Button variant="outlined" color="inherit" onClick={contractDialog.onFalse}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardContent>
  );
}
