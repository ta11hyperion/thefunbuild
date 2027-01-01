// The shell's words: the brand, the rail and the account menu.
export const SHELL_COPY = {
  brand: 'The Fun Build',
  subtitle: 'An architecture studio',
  projects: 'Projects',
  rail: { navLabel: 'Your space navigation', yourSpace: 'Your space', footnote: 'One studio for every home you can imagine.', collapse: 'Collapse application sidebar', expand: 'Expand application sidebar' },
  account: { menu: (name: string) => `Account menu · ${name}`, guest: 'Create your space', workspace: 'Family workspace', signOut: 'Sign out' },
} as const;
