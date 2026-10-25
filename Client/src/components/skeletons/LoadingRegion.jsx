import { Box } from '@mui/material';

// One progressbar for content that's loading. Give it a Skeleton and a count to repeat, or the
// placeholders as children.
export function LoadingRegion({ label, count, Skeleton, component, sx, children }) {
  return (
    <Box component={component} role="progressbar" aria-label={label} sx={sx}>
      {
        Skeleton
          ? Array.from({ length: count }, (_, index) => <Skeleton key={index} />)
          : children
      }
    </Box>
  );
}
