import { StatusChip } from './StatusChip';

export function UnavailableChip({ Details }) {
  return <StatusChip label="Unavailable" color="info" borderColor="secondary" Details={Details} />;
}
