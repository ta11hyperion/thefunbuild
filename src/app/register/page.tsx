import { AuthStage } from '@/components/public/AuthStage';
import { media } from '@/server/content/media/manifest';

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <AuthStage mode="register" next={next ?? '/projects'} media={media('garden-gable-sunset')} />;
}
