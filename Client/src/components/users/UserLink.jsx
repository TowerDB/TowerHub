import { Link } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { UserBadge } from './UserBadge';

export function UserLink({ id, name, badge }) {
  return (
    <>
      <Link component={RouterLink} to={`/users/${id}`} color="inherit">{name}</Link>
      <UserBadge badge={badge} />
    </>
  );
}
