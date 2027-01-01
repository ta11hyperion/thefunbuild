// The Projects page's words: the page, a project's card, the search and the dialog that creates a project.
export const PROJECTS_COPY = {
  kicker: 'YOUR SPACE  /  AN ARCHITECTURE STUDIO',
  title: ['Your projects,', 'your imagination.'],
  lede: 'Every remarkable home begins with a feeling. Return to a project you love, or start another.',
  create: '＋ Create a project',
  yours: 'Your projects',
  yoursSub: (n: number) => `${n} project${n === 1 ? '' : 's'} taking shape.`,
  noneSub: 'No projects yet. A name is enough to begin.',
  firstTitle: 'Your first project begins here.',
  firstBody: 'Give it a name. You can shape the rest in your own time.',
  card: { updated: (d: string) => `Updated ${d}` },
  createCard: { title: 'Another project begins here.', body: 'Start with a feeling, a sketch, or a thought worth exploring.', cta: 'Create a project →' },
  search: { label: 'Search your projects', placeholder: 'Search your projects by name', clear: 'Clear search', count: (shown: number, total: number) => `${shown} of ${total} project${total === 1 ? '' : 's'}`, none: (q: string) => `No projects match “${q}”.` },
  remove: {
    ask: 'Delete this project? It is removed for good, and this cannot be undone.',
    keep: 'Keep it', yes: 'Delete project', going: 'Deleting…',
    failed: 'That project could not be deleted just now. Please try again.',
  },
  dialog: {
    title: 'Name your project', lede: 'Give your new project a name. You can shape the rest later.',
    name: 'What shall we call it?', namePlaceholder: 'Our next home', nameDefault: 'Our new home',
    later: 'Not now', go: 'Create project →', going: 'Creating…',
    nameError: 'Please give your new project a name (up to 100 characters).', failed: 'The project could not be created just now. Please try again.',
  },
} as const;
