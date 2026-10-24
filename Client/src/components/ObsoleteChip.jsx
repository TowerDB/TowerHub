import { StatusChip } from './StatusChip';

export function ObsoleteChip({ Details }) {
  return <StatusChip label="Obsolete" color="error" Details={Details} />;
}
