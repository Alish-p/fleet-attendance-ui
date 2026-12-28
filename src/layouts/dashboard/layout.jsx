import { useMemo } from 'react';

import { useTheme } from '@mui/material/styles';
import { iconButtonClasses } from '@mui/material/IconButton';

import { useBoolean } from 'src/hooks/use-boolean';

import { varAlpha, stylesMode } from 'src/theme/styles';

import { bulletColor } from 'src/components/nav-section';
import { useSettingsContext } from 'src/components/settings';

import { useAuthContext } from 'src/auth/hooks';
import { useTenantContext } from 'src/auth/tenant';

import { Main } from './main';
import { NavMobile } from './nav-mobile';
import { layoutClasses } from '../classes';
import { NavVertical } from './nav-vertical';
import { NavHorizontal } from './nav-horizontal';
import { _account } from '../config-nav-account';
import { HeaderBase } from '../core/header-base';
import { LayoutSection } from '../core/layout-section';
import { navData as dashboardNavData } from '../config-nav-dashboard';

export function DashboardLayout({ sx, children, data }) {
  const theme = useTheme();
  const mobileNavOpen = useBoolean();
  const settings = useSettingsContext();
  const navColorVars = useNavColorVars(theme, settings);
  const layoutQuery = 'lg';
  const tenant = useTenantContext();
  const { user } = useAuthContext();

  const rawNavData = data?.nav ?? dashboardNavData;
  const navData = useMemo(() => filterNavByPermissions(rawNavData, user), [rawNavData, user]);

  const workspaces = [
    {
      id: tenant?._id || 'default',
      name: tenant?.name || 'FleetAttend',
      plan: 'Dedicated',
      logo: tenant?.logoUrl || '/logo/logo-single-192.png',
    },
  ];

  const isNavMini = settings.navLayout === 'mini';
  const isNavHorizontal = settings.navLayout === 'horizontal';
  const isNavVertical = isNavMini || settings.navLayout === 'vertical';

  return (
    <>
      <NavMobile
        data={navData}
        open={mobileNavOpen.value}
        onClose={mobileNavOpen.onFalse}
        cssVars={navColorVars.section}
      />

      <LayoutSection
        headerSection={
          <HeaderBase
            layoutQuery={layoutQuery}
            disableElevation={isNavVertical}
            onOpenNav={mobileNavOpen.onTrue}
            data={{ nav: navData, account: _account, workspaces }}
            slots={{
              bottomArea: isNavHorizontal ? (
                <NavHorizontal
                  data={navData}
                  layoutQuery={layoutQuery}
                  cssVars={navColorVars.section}
                />
              ) : null,
            }}
            slotProps={{
              toolbar: {
                sx: {
                  [`& [data-slot="logo"]`]: { display: 'none' },
                  [`& [data-area="right"]`]: { gap: { xs: 0, sm: 0.75 } },
                  ...(isNavHorizontal && {
                    bgcolor: 'var(--layout-nav-bg)',
                    [`& .${iconButtonClasses.root}`]: {
                      color: 'var(--layout-nav-text-secondary-color)',
                    },
                    [theme.breakpoints.up(layoutQuery)]: {
                      height: 'var(--layout-nav-horizontal-height)',
                    },
                  }),
                },
              },
              container: {
                maxWidth: false,
                sx: { ...(isNavVertical && { px: { [layoutQuery]: 5 } }) },
              },
            }}
          />
        }
        sidebarSection={
          isNavHorizontal ? null : (
            <NavVertical
              data={navData}
              isNavMini={isNavMini}
              layoutQuery={layoutQuery}
              cssVars={navColorVars.section}
              onToggleNav={() =>
                settings.onUpdateField(
                  'navLayout',
                  settings.navLayout === 'vertical' ? 'mini' : 'vertical'
                )
              }
            />
          )
        }
        footerSection={null}
        cssVars={{
          ...navColorVars.layout,
          '--layout-transition-easing': 'linear',
          '--layout-transition-duration': '120ms',
          '--layout-nav-mini-width': '88px',
          '--layout-nav-vertical-width': '280px',
          '--layout-nav-horizontal-height': '64px',
          '--layout-dashboard-content-pt': theme.spacing(2),
          '--layout-dashboard-content-pb': theme.spacing(8),
          '--layout-dashboard-content-px': theme.spacing(4),
        }}
        sx={{
          [`& .${layoutClasses.hasSidebar}`]: {
            [theme.breakpoints.up(layoutQuery)]: {
              transition: theme.transitions.create(['padding-left'], {
                easing: 'var(--layout-transition-easing)',
                duration: 'var(--layout-transition-duration)',
              }),
              pl: isNavMini ? 'var(--layout-nav-mini-width)' : 'var(--layout-nav-vertical-width)',
            },
          },
          ...sx,
        }}
      >
        <Main isNavHorizontal={isNavHorizontal}>{children}</Main>
      </LayoutSection>
    </>
  );
}

function useNavColorVars(theme, settings) {
  const {
    vars: { palette },
  } = theme;

  return useMemo(() => {
    if (settings.navColor === 'apparent') {
      return {
        layout: {
          '--layout-nav-bg': palette.grey[900],
          '--layout-nav-horizontal-bg': varAlpha(palette.grey['900Channel'], 0.96),
          '--layout-nav-border-color': 'transparent',
          '--layout-nav-text-primary-color': palette.common.white,
          '--layout-nav-text-secondary-color': palette.grey[500],
          '--layout-nav-text-disabled-color': palette.grey[600],
          [stylesMode.dark]: {
            '--layout-nav-bg': palette.grey[800],
            '--layout-nav-horizontal-bg': varAlpha(palette.grey['800Channel'], 0.8),
          },
        },
        section: {
          '--nav-item-caption-color': palette.grey[600],
          '--nav-subheader-color': palette.grey[600],
          '--nav-subheader-hover-color': palette.common.white,
          '--nav-item-color': palette.grey[500],
          '--nav-item-root-active-color': palette.primary.light,
          '--nav-item-root-open-color': palette.common.white,
          '--nav-bullet-light-color': bulletColor.dark,
        },
      };
    }

    return {
      layout: {
        '--layout-nav-bg': palette.background.default,
        '--layout-nav-horizontal-bg': varAlpha(palette.background.defaultChannel, 0.8),
        '--layout-nav-border-color': varAlpha(palette.grey['500Channel'], 0.12),
        '--layout-nav-text-primary-color': palette.text.primary,
        '--layout-nav-text-secondary-color': palette.text.secondary,
        '--layout-nav-text-disabled-color': palette.text.disabled,
        [stylesMode.dark]: {
          '--layout-nav-border-color': varAlpha(palette.grey['500Channel'], 0.08),
          '--layout-nav-horizontal-bg': varAlpha(palette.background.defaultChannel, 0.96),
        },
      },
      section: {},
    };
  }, [
    palette.background.default,
    palette.background.defaultChannel,
    palette.common.white,
    palette.grey,
    palette.primary.light,
    palette.text.disabled,
    palette.text.primary,
    palette.text.secondary,
    settings.navColor,
  ]);
}

function canUserAccessAnyAction(user, resource) {
  if (!resource) return true;
  if (user?.role === 'owner' || user?.role === 'admin' || user?.role === 'super') return true;
  const resourcePermissions = user?.permissions?.[resource];
  if (!resourcePermissions) return false;
  return Object.values(resourcePermissions).some((val) => val === true);
}

function filterNavByPermissions(navSections, user) {
  if (!navSections || !user) return navSections;

  return navSections
    .map((section) => {
      const items = Array.isArray(section.items)
        ? section.items.filter((item) => canUserAccessAnyAction(user, item.resource))
        : section.items;

      if (Array.isArray(section.items) && (!items || items.length === 0)) {
        return null;
      }
      return { ...section, items };
    })
    .filter(Boolean);
}
