import { Link } from '@mui/material';
import { Link as RouterLink } from 'react-router';

// A removed item has no page to link to.
export function ItemLink({ slug, name, isRemoved = false, ...props }) {
  return isRemoved
    ? name
    : (
        <Link component={RouterLink} to={`/items/${slug}`} underline="hover" {...props}>
          {name}
        </Link>
      );
}
