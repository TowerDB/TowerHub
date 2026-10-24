import { Link } from '@mui/material';
import { Link as RouterLink } from 'react-router';

export function EternalLink({ slug, name, ...props }) {
  return (
    <Link component={RouterLink} to={`/eternals/${slug}`} underline="hover" {...props}>
      {name}
    </Link>
  );
}
