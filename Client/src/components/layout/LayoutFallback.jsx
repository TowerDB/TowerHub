import { Layout } from './Layout';

// What the router shows while the first page's chunk loads.
export function LayoutFallback() {
  return <Layout isLoading />;
}
