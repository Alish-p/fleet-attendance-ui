import LinearProgress from '@mui/material/LinearProgress';

// ----------------------------------------------------------------------

export function TableLoadingBar({ loading, sx }) {
  if (!loading) {
    return null;
  }

  return (
    <LinearProgress
      aria-label="Loading table data"
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
        height: 2,
        borderRadius: 0,
        ...sx,
      }}
    />
  );
}
