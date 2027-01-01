'use client';

// Sign-up and sign-in on the prototype's auth stage (screen 02): a 52% / 48% grid, the photograph in a 26px-radius
// panel with the brand and the quote, the form centred in the right column. Real email + password through Better
// Auth; no social buttons (owner decision B). The art panel also carries the short benefits list from the journey board.
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';
import { friendlyError, safeNext } from '@/lib/auth/next';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/icons';
import { Input } from '@/components/ui/Input';
import { Overline } from '@/components/ui/Overline';
import { Wordmark } from '@/components/ui/Wordmark';
import { authClient } from '@/lib/auth/client';
import { mediaLabel, type MediaRecord } from '@/lib/media/contracts';

export type AuthStageProps = {
  mode: 'register' | 'login';
  /** Where to go after success. Only local paths are accepted. */
  next: string;
  media: MediaRecord;
};

const COPY = {
  art: {
    overline: 'Your next chapter starts here',
    headline: "Let's imagine something extraordinary.",
    body: 'A thoughtful design is born from understanding your life.',
    benefits: ['Chat with Luna, your architectural collaborator', 'Explore styles and inspiration', 'Create and edit real 2D and 3D homes', 'Save your ideas and revisit any time'],
  },
  register: {
    overline: 'Step 01 / Your space',
    headline: ['Welcome', 'to the beginning.'],
    body: 'Create a free space to save your conversations, architectural ideas, and designs.',
    submit: 'Create my space ↗',
    pending: 'Creating your space…',
    switchLead: 'Already have a space?',
    switchLabel: 'Sign in ↗',
  },
  login: {
    overline: 'Your space',
    headline: ['Welcome back.'],
    body: 'Sign in to pick up your conversations, ideas and designs where you left them.',
    submit: 'Sign in ↗',
    pending: 'Signing in…',
    switchLead: 'New here?',
    switchLabel: 'Create my space ↗',
  },
  /** Shown when the visitor was on their way somewhere personal, so signing in reads as a continuation. */
  intent: { projects: 'Your projects are kept in your space.' },
  fields: { name: 'Your name', email: 'Email address', password: 'Password' },
} as const;

/** Where the visitor was going, in words: their projects. */
export function intentFor(next: string): string | null {
  const target = safeNext(next);
  // A destination the redirect guard refused says nothing about where the visitor was going.
  if (target !== next) return null;
  const path = new URL(target, 'http://local').pathname;
  return path === '/projects' || path.startsWith('/projects/') ? COPY.intent.projects : null;
}

export function AuthStage({ mode, next, media }: AuthStageProps) {
  const router = useRouter();
  const ids = { name: useId(), email: useId(), password: useId() };
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const register = mode === 'register';
  const copy = COPY[mode];
  const label = mediaLabel(media.kind);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    const result = register
      ? await authClient.signUp.email({ name: name.trim() || email.split('@')[0]!, email: email.trim(), password })
      : await authClient.signIn.email({ email: email.trim(), password });
    setPending(false);
    if (result.error) {
      setPassword('');
      setError(friendlyError(result.error.status, result.error.code));
      return;
    }
    router.push(safeNext(next));
    router.refresh();
  }

  const switchHref = `${register ? '/login' : '/register'}?next=${encodeURIComponent(safeNext(next))}`;
  const intent = intentFor(next);

  return (
    <div data-ux1="" className="h-full overflow-y-auto" data-testid="auth-stage">
      <div className="grid min-h-full bg-[#f7f7f3] md:grid-cols-[52%_48%]">
        {/* Art panel */}
        <div className="relative m-[18px] min-h-[320px] overflow-hidden rounded-[26px] md:min-h-[700px]" data-testid="auth-art">
          <Image src={media.src} alt={media.alt} fill priority sizes="(min-width: 768px) 52vw, 100vw" className="object-cover" />
          <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(15,27,23,.75), transparent 68%)' }} />
          <div className="absolute left-6 top-6 md:left-12 md:top-10">
            <Wordmark tone="light" size={24} tagline="an architecture studio" />
          </div>
          {label ? (
            <span className="pointer-events-none absolute right-5 top-6 rounded-md bg-white/85 px-2 py-1 text-[10px] font-[650] uppercase tracking-[0.12em] text-[#58705f] backdrop-blur-sm md:right-8 md:top-10">
              {label}
            </span>
          ) : null}
          <div className="absolute bottom-8 left-6 max-w-[470px] text-white md:bottom-[70px] md:left-[55px]">
            <ul className="mb-7 hidden list-none flex-col gap-1.5 p-0 text-[12px] text-[#e2e7df] md:flex">
              {COPY.art.benefits.map((benefit) => (
                <li key={benefit} className="flex items-center gap-2">
                  <Icon name="check" size={13} className="text-[#b9d8c5]" />
                  {benefit}
                </li>
              ))}
            </ul>
            <Overline className="text-[#e2e2dc]">{COPY.art.overline}</Overline>
            <h2 className="my-2 font-display text-[36px] font-normal leading-[1.05] tracking-[-0.045em] md:text-[56px]">{COPY.art.headline}</h2>
            <p className="my-[14px] text-[14px] text-[#f0f2e9]">{COPY.art.body}</p>
          </div>
        </div>

        {/* Form */}
        <div className="flex max-w-[690px] flex-col justify-center px-[8vw] py-10 md:px-[10vw] md:py-[7vw]" data-testid="auth-form">
          <Overline>{copy.overline}</Overline>
          <h1 className="mb-3 mt-[15px] font-display text-[40px] font-normal leading-[1.07] tracking-[-0.04em] text-ink md:text-[52px]">
            {copy.headline.map((line, index) => (
              <span key={line}>
                {line}
                {index < copy.headline.length - 1 ? <br /> : null}
              </span>
            ))}
          </h1>
          <p className="mb-[25px] mt-[15px] text-[15px] text-muted">{copy.body}</p>
          {intent ? (
            <p className="-mt-2 mb-5 rounded-[14px] border border-[#d7e4d9] bg-[#eef4ee] px-4 py-3 text-[13px] text-[#3e5a49]" data-testid="auth-intent">
              {intent}
            </p>
          ) : null}
          <form onSubmit={handleSubmit} className="flex flex-col" noValidate>
            {register ? (
              <>
                <label htmlFor={ids.name} className="sr-only">
                  {COPY.fields.name}
                </label>
                <Input id={ids.name} className="mb-3" placeholder={COPY.fields.name} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={100} />
              </>
            ) : null}
            <label htmlFor={ids.email} className="sr-only">
              {COPY.fields.email}
            </label>
            <Input id={ids.email} type="email" required className="mb-3" placeholder={COPY.fields.email} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <label htmlFor={ids.password} className="sr-only">
              {COPY.fields.password}
            </label>
            <Input
              id={ids.password}
              type="password"
              required
              minLength={8}
              className="mb-3"
              placeholder={COPY.fields.password}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={register ? 'new-password' : 'current-password'}
            />
            {error ? (
              <p role="alert" data-testid="auth-error" className="mb-3 mt-1 rounded-[14px] border border-[#e9d3cc] bg-[#f9ede5] px-4 py-3 text-[13px] text-[#8a4a2f]">
                {error}
              </p>
            ) : null}
            <Button type="submit" disabled={pending} className="my-[7px] w-full">
              {pending ? copy.pending : copy.submit}
            </Button>
          </form>
          <div className="mt-[18px] text-center text-[11px] leading-[1.5] text-[#9ba49e]">
            <div>
              {copy.switchLead}{' '}
              <Link href={switchHref} className="text-[#5c7c67] hover:underline">
                {copy.switchLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
