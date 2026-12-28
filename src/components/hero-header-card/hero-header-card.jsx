import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import CardContent from '@mui/material/CardContent';

import { RouterLink } from 'src/routes/components';

import { bgGradient } from 'src/theme/styles';

import { Iconify } from '../iconify';
import { ActionMenuBar } from './action-menu-bar';

export function HeroHeaderCard({
  icon,
  title,
  status,
  meta = [],
  action,
  actions,
  menus,
  gradient,
  sx,
  ...other
}) {
  const theme = useTheme();

  const background =
    gradient || `100deg, ${theme.vars.palette.primary.main}, ${theme.vars.palette.primary.lighter}`;

  const hasControls = Boolean(
    action ||
      (menus && menus.some((menu) => !menu.items || menu.items.length > 0)) ||
      (actions && actions.length > 0)
  );

  return (
    <Card
      sx={{
        ...bgGradient({ color: background }),
        color: 'common.white',
        position: 'relative',
        overflow: 'hidden',
        ...sx,
      }}
      {...other}
    >
      <CardContent sx={{ position: 'relative', zIndex: 1 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          alignItems={{ xs: 'stretch', md: 'flex-start' }}
          justifyContent="space-between"
          spacing={{ xs: 2, md: 3 }}
        >
          {/* Left: title, status, and meta */}
          <Stack spacing={1.5} sx={{ minWidth: 0, flex: 1 }}>
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              flexWrap="wrap"
              useFlexGap
            >
              {icon && (
                <Iconify
                  icon={icon}
                  sx={{
                    width: { xs: 26, md: 32 },
                    height: { xs: 26, md: 32 },
                    flexShrink: 0,
                  }}
                />
              )}
              <Typography
                variant="h3"
                component="h1"
                sx={{
                  fontWeight: 700,
                  fontSize: { xs: '1.375rem', sm: '1.625rem', md: '2rem' },
                  wordBreak: 'break-word',
                }}
              >
                {title}
              </Typography>
              {status && (
                <Chip
                  label={status}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.2)',
                    color: 'common.white',
                    fontWeight: 600,
                  }}
                />
              )}
            </Stack>

            {/* Meta row below title */}
            {!!meta.length && (
              <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                {meta.map((item) => (
                  <Stack key={item.label} direction="row" spacing={0.75} alignItems="center">
                    {item.icon && (
                      <Iconify icon={item.icon} width={16} height={16} sx={{ flexShrink: 0 }} />
                    )}
                    {item.href ? (
                      <Link
                        component={RouterLink}
                        href={item.href}
                        variant="body2"
                        color="white"
                        sx={{ opacity: 0.9 }}
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <Typography variant="body2" sx={{ opacity: 0.9 }}>
                        {item.label}
                      </Typography>
                    )}
                  </Stack>
                ))}
              </Stack>
            )}
          </Stack>

          {/* Right (desktop) / Bottom row (mobile): actions & menus */}
          {hasControls && (
            <Box
              sx={{
                flexShrink: 0,
                pt: action ? 0 : { xs: 1.5, md: 0 },
                borderTop: action
                  ? 'none'
                  : { xs: '1px dashed rgba(255, 255, 255, 0.24)', md: 'none' },
              }}
            >
              {action || <ActionMenuBar menus={menus} actions={actions} />}
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
