import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useRef, useMemo, useState, useEffect } from 'react';
import { Popup, useMap, Marker, Polyline, TileLayer, MapContainer } from 'react-leaflet';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import CircularProgress from '@mui/material/CircularProgress';

import { fToNow, fDateTime } from 'src/utils/format-time';

import { useVehicleFastag } from 'src/query/use-fastag';

import { Iconify } from 'src/components/iconify';
import { createCircleIcon } from 'src/components/map';
import { EmptyContent } from 'src/components/empty-content';

// ----------------------------------------------------------------------

function hasCoordinates(crossing) {
  return (
    typeof crossing?.latitude === 'number' &&
    typeof crossing?.longitude === 'number' &&
    Number.isFinite(crossing.latitude) &&
    Number.isFinite(crossing.longitude)
  );
}

function buildGoogleMapsUrl(latitude, longitude) {
  return `https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`;
}

// ----------------------------------------------------------------------

function JourneyMapController({ stops, activeIndex, hasNavigated, markerRefs }) {
  const map = useMap();

  useEffect(() => {
    if (stops.length === 0) return;

    if (stops.length === 1) {
      map.setView([stops[0].latitude, stops[0].longitude], 11);
      return;
    }

    const bounds = L.latLngBounds(stops.map((stop) => [stop.latitude, stop.longitude]));
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
  }, [map, stops]);

  useEffect(() => {
    if (!hasNavigated) return undefined;

    const target = stops[activeIndex];
    if (!target) return undefined;

    map.flyTo([target.latitude, target.longitude], Math.max(map.getZoom(), 10), {
      duration: 0.6,
    });

    const timeout = setTimeout(() => {
      const marker = markerRefs.current?.[activeIndex];
      if (marker) {
        marker.openPopup();
      }
    }, 350);

    return () => clearTimeout(timeout);
  }, [activeIndex, hasNavigated, map, markerRefs, stops]);

  return null;
}

// ----------------------------------------------------------------------

function FastagJourneyMap({ stops, activeIndex, hasNavigated, onSelectStop, compact }) {
  const theme = useTheme();
  const markerRefs = useRef({});

  const markerIcons = useMemo(
    () =>
      stops.map((_, idx) => {
        const isActive = idx === activeIndex;
        return createCircleIcon(
          isActive ? theme.palette.primary.main : theme.palette.grey[600],
          String(idx + 1),
          isActive ? 32 : 24
        );
      }),
    [activeIndex, stops, theme.palette.grey, theme.palette.primary.main]
  );

  if (stops.length === 0) {
    return null;
  }

  const positions = stops.map((stop) => [stop.latitude, stop.longitude]);
  const lastStop = stops[stops.length - 1];
  const mapKey = `${stops.length}-${lastStop.latitude}-${lastStop.longitude}`;
  const canGoPrev = activeIndex > 0;
  const canGoNext = activeIndex < stops.length - 1;

  const stopMapEvent = (event) => {
    event.stopPropagation();
  };

  return (
    <Box
      sx={{
        position: 'relative',
        height: compact ? 220 : 320,
        borderRadius: 1.5,
        overflow: 'hidden',
      }}
    >
      <MapContainer
        key={mapKey}
        center={[lastStop.latitude, lastStop.longitude]}
        zoom={11}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <JourneyMapController
          stops={stops}
          activeIndex={activeIndex}
          hasNavigated={hasNavigated}
          markerRefs={markerRefs}
        />

        {positions.length > 1 && (
          <Polyline
            positions={positions}
            pathOptions={{
              color: theme.palette.primary.main,
              weight: 3,
              dashArray: '8, 6',
              opacity: 0.85,
            }}
          />
        )}

        {stops.map((stop, idx) => {
          const isActive = idx === activeIndex;
          const isLatest = idx === stops.length - 1;
          const stopKey = stop.seqNo || `${stop.tollPlazaId || 'stop'}-${stop.readerReadTime || idx}`;

          return (
            <Marker
              key={stopKey}
              ref={(ref) => {
                markerRefs.current[idx] = ref;
              }}
              position={[stop.latitude, stop.longitude]}
              icon={markerIcons[idx]}
              zIndexOffset={isActive ? 1000 : idx}
              eventHandlers={{
                click: () => onSelectStop(idx),
              }}
            >
              <Popup>
                <Stack spacing={0.5} sx={{ minWidth: 160 }}>
                  <Typography variant="subtitle2" sx={{ lineHeight: 1.3 }}>
                    {stop.tollPlazaName || 'Unknown Toll Plaza'}
                    {isLatest ? ' (Latest)' : ''}
                  </Typography>
                  {stop.readerReadTime && (
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {fDateTime(stop.readerReadTime)}
                    </Typography>
                  )}
                  <Link
                    href={buildGoogleMapsUrl(stop.latitude, stop.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="caption"
                    underline="hover"
                    sx={{ fontWeight: 600 }}
                  >
                    Open in Google Maps
                  </Link>
                </Stack>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {stops.length > 1 && (
        <Stack
          direction="row"
          alignItems="center"
          spacing={0.5}
          onClick={stopMapEvent}
          onDoubleClick={stopMapEvent}
          onMouseDown={stopMapEvent}
          sx={{
            position: 'absolute',
            bottom: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1000,
            px: 0.75,
            py: 0.25,
            borderRadius: 99,
            bgcolor: alpha(theme.palette.background.paper, 0.92),
            border: `1px solid ${alpha(theme.palette.grey[500], 0.24)}`,
            boxShadow: theme.customShadows?.z8 || theme.shadows[4],
            backdropFilter: 'blur(6px)',
          }}
        >
          <IconButton
            size="small"
            aria-label="Previous toll plaza"
            disabled={!canGoPrev}
            onClick={() => onSelectStop(activeIndex - 1)}
          >
            <Iconify icon="eva:arrow-ios-back-fill" width={18} />
          </IconButton>

          <Typography
            variant="caption"
            sx={{ px: 0.75, fontWeight: 700, color: 'text.primary', whiteSpace: 'nowrap' }}
          >
            {activeIndex + 1} / {stops.length}
          </Typography>

          <IconButton
            size="small"
            aria-label="Next toll plaza"
            disabled={!canGoNext}
            onClick={() => onSelectStop(activeIndex + 1)}
          >
            <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
          </IconButton>
        </Stack>
      )}
    </Box>
  );
}

// ----------------------------------------------------------------------

export function VehicleFastagTrackingCard({ vehicleNo, compact = false, sx }) {
  const [selectedStopIndex, setSelectedStopIndex] = useState(null);
  const [hasNavigated, setHasNavigated] = useState(false);

  const { data, isLoading, isError, error, refetch } = useVehicleFastag(vehicleNo, {
    enabled: Boolean(vehicleNo),
  });

  const crossings = useMemo(
    () => (Array.isArray(data?.crossings) ? data.crossings : []),
    [data?.crossings]
  );

  // Reverse descending crossings so navigation & polyline flow chronologically: 1 (oldest) -> N (latest).
  const journeyStops = useMemo(() => crossings.filter(hasCoordinates).reverse(), [crossings]);

  useEffect(() => {
    setSelectedStopIndex(null);
    setHasNavigated(false);
  }, [vehicleNo, journeyStops.length]);

  if (!vehicleNo) {
    return null;
  }

  const latestStopIndex = journeyStops.length > 0 ? journeyStops.length - 1 : 0;
  const activeStopIndex =
    selectedStopIndex !== null && selectedStopIndex >= 0 && selectedStopIndex < journeyStops.length
      ? selectedStopIndex
      : latestStopIndex;

  const displayCrossing = journeyStops[activeStopIndex] || data?.lastCrossing || crossings[0] || null;
  const relativeTime = displayCrossing?.readerReadTime ? fToNow(displayCrossing.readerReadTime) : null;
  const formattedTime = displayCrossing?.readerReadTime
    ? fDateTime(displayCrossing.readerReadTime)
    : null;
  const hasDisplayCoords = hasCoordinates(displayCrossing);

  const handleSelectStop = (nextIndex) => {
    if (nextIndex < 0 || nextIndex >= journeyStops.length) return;
    setSelectedStopIndex(nextIndex);
    setHasNavigated(true);
  };

  return (
    <Card sx={sx}>
      <CardHeader
        title="Last Known Location"
        avatar={<Iconify icon="mdi:highway" color="primary.main" width={24} />}
        sx={{
          p: 2.5,
          pb: 1.5,
          '& .MuiCardHeader-avatar': { mr: 1 },
          '& .MuiCardHeader-title': {
            fontWeight: 'fontWeightBold',
            fontSize: compact ? '0.95rem' : undefined,
          },
        }}
      />

      <Stack spacing={2} sx={{ px: 2.5, pb: 2.5 }}>
        {isLoading && (
          <Stack alignItems="center" justifyContent="center" sx={{ py: 4 }} spacing={1}>
            <CircularProgress size={24} />
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              Fetching location…
            </Typography>
          </Stack>
        )}

        {!isLoading && isError && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => refetch()}>
                Retry
              </Button>
            }
          >
            {typeof error === 'string' ? error : error?.message || 'Failed to fetch location.'}
          </Alert>
        )}

        {!isLoading && !isError && !displayCrossing && (
          <EmptyContent
            filled
            title="No recent toll crossings found"
            description="This vehicle either has no FASTag record or hasn’t crossed a toll plaza recently."
            sx={{ py: compact ? 3 : 5, borderRadius: 1 }}
          />
        )}

        {!isLoading && !isError && displayCrossing && (
          <>
            <FastagJourneyMap
              stops={journeyStops}
              activeIndex={activeStopIndex}
              hasNavigated={hasNavigated}
              onSelectStop={handleSelectStop}
              compact={compact}
            />

            <Stack
              direction="row"
              alignItems="flex-start"
              justifyContent="space-between"
              spacing={1.5}
            >
              <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ minWidth: 0 }}>
                <Iconify
                  icon="solar:map-point-bold"
                  width={18}
                  sx={{ color: 'primary.main', mt: 0.25, flexShrink: 0 }}
                />
                <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" sx={{ wordBreak: 'break-word' }}>
                    {displayCrossing.tollPlazaName || 'Unknown Toll Plaza'}
                  </Typography>
                  {formattedTime && (
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {formattedTime}
                    </Typography>
                  )}
                </Stack>
              </Stack>

              <Stack alignItems="flex-end" spacing={0.25} sx={{ flexShrink: 0 }}>
                {relativeTime && (
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                    {relativeTime} ago
                  </Typography>
                )}
                {hasDisplayCoords && (
                  <Link
                    href={buildGoogleMapsUrl(displayCrossing.latitude, displayCrossing.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="caption"
                    underline="hover"
                    sx={{ fontWeight: 600 }}
                  >
                    Map
                  </Link>
                )}
              </Stack>
            </Stack>
          </>
        )}
      </Stack>
    </Card>
  );
}
