import { Link } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { RoleBadge } from './RoleBadge';

export function UserLink({ id, name, role }) {
  return (
    <>
      <Link component={RouterLink} to={`/users/${id}`} color="inherit">{name}</Link>
      <RoleBadge role={role} />
    </>
  );
}
