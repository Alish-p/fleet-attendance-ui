import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { RouterLink } from 'src/routes/components';

import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';

// ----------------------------------------------------------------------

export function DetailSectionHeader({ icon, title }) {
  return (
    <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 2.5, pt: 1.5, pb: 1 }}>
      {icon && <Iconify icon={icon} width={16} sx={{ color: 'primary.main' }} />}
      <Typography
        variant="caption"
        sx={{
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          color: 'text.secondary',
        }}
      >
        {title}
      </Typography>
    </Stack>
  );
}

// ----------------------------------------------------------------------

export function DetailInfoRow({ icon, label, value }) {
  if (value === undefined || value === null || value === '' || value === '-') return null;

  return (
    <Stack
      direction="row"
      alignItems="flex-start"
      justifyContent="space-between"
      spacing={1.5}
      sx={{ typography: 'body2', minHeight: 24 }}
    >
      <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minWidth: 0, flexShrink: 0 }}>
        {icon && <Iconify icon={icon} width={16} sx={{ color: 'text.disabled', flexShrink: 0 }} />}
        <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>
          {label}
        </Typography>
      </Stack>
      <Box sx={{ textAlign: 'right', minWidth: 0, flex: 1, ml: 1 }}>
        {typeof value === 'string' || typeof value === 'number' ? (
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              fontSize: '0.8125rem',
              color: 'text.primary',
              wordBreak: 'break-word',
            }}
          >
            {value}
          </Typography>
        ) : (
          value
        )}
      </Box>
    </Stack>
  );
}

// ----------------------------------------------------------------------

export function DetailSummaryTile({ icon, label, value, color = 'primary' }) {
  return (
    <Card sx={{ p: 2.5, height: 1 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5 }}>
            {label}
          </Typography>
          <Typography variant="h4" noWrap>
            {value}
          </Typography>
        </Box>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: `${color}.lighter`,
            color: `${color}.dark`,
            flexShrink: 0,
          }}
        >
          <Iconify icon={icon} width={24} />
        </Box>
      </Stack>
    </Card>
  );
}

// ----------------------------------------------------------------------

export function DetailStateFallback({ isLoading, isError, title, backHref, backLabel }) {
  return (
    <DashboardContent>
      <Card sx={{ py: 8, px: 3 }}>
        {isLoading ? (
          <Stack alignItems="center" spacing={2}>
            <CircularProgress size={32} />
            <Typography variant="body2" color="text.secondary">
              Loading details...
            </Typography>
          </Stack>
        ) : (
          <EmptyContent
            title={isError ? `Failed to load ${title}` : `${title} not found`}
            action={
              <Button
                component={RouterLink}
                href={backHref}
                variant="contained"
                startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
                sx={{ mt: 2 }}
              >
                {backLabel}
              </Button>
            }
          />
        )}
      </Card>
    </DashboardContent>
  );
}
