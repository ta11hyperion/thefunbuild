import { Landing } from '@/components/public/Landing';
import { landingSource } from '@/server/content/landing/source';

// The landing page, server-rendered from the same source that its content is kept in.
export const dynamic = 'force-dynamic';

export default function Home() {
  return <Landing data={landingSource().data} />;
}
