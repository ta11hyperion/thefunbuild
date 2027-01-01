import './app.css';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/shell/AppShell';

// Every page a person uses after arriving lives under this layout: one shell, mounted once.
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
