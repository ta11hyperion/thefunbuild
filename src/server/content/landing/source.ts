// The landing page's content, from thefunbuild-docs/ux1/UX1_LANDING_PAGE_CONTENT.md. The hero follows the owner's
// full-width design of 2026-10-26 (photograph, headline, two buttons, four highlights); the other sections are the
// approved extension. Style tiles come from the repository's style-guide cards. Fixture provenance: the page is product
// copy, not a claim about any person or capability; the Luna conversation is labelled illustrative on the page.
import { fixtureProvenance } from '@/lib/content/provenance';
import { LandingResponseSchema, type LandingResponse } from '@/lib/landing/contracts';
import { media } from '@/server/content/media/manifest';

export function landingSource(): LandingResponse {
  return LandingResponseSchema.parse({
    data: {
      nav: {
        links: [
          { label: 'Home', href: '/' },
          { label: 'How it works', href: '#how-it-works' },
          // No pricing page yet: the cost answer is in the questions at the end.
          { label: 'Pricing', href: '#faq' },
        ],
        signIn: { label: 'Sign in', href: '/login' },
        start: { label: 'Get started', href: '/register' },
      },
      hero: {
        headline: ['The home you imagine.', 'The design you build together.'],
        body: ['Collaborate with Luna, your AI architect,', 'explore ideas, and create a real, editable home design.'],
        primary: { label: 'Start designing', href: '/projects' },
        secondary: { label: 'See how it works', href: '#how-it-works' },
        highlights: [
          { icon: 'chat', title: 'Chat with Luna', body: 'Your architectural collaborator' },
          { icon: 'cube', title: 'Real 2D & 3D design', body: 'Explore and edit your home' },
          { icon: 'journal', title: 'Architectural knowledge', body: 'Ideas grounded in expertise' },
          { icon: 'architects', title: 'Your home, together', body: 'Designed around your family' },
        ],
        media: media('landing-hero-dusk'),
      },
      features: [
        { id: 'chat', icon: 'sparkle', title: 'Chat with Luna', body: 'Luna asks what an architect would ask, finds the examples worth seeing, and tells you where the trade-offs are.' },
        { id: 'vision', icon: 'vision', title: 'Your living vision', body: 'Every preference, decision and open question is kept in one evolving picture of your home, with who said what and why.' },
        { id: 'studio', icon: 'studio', title: 'Real editable spaces', body: 'When you’re ready, that understanding becomes a floor plan and a 3D home you can walk through and change. Not a picture you can’t touch.' },
        { id: 'knowledge', icon: 'journal', title: 'Architecture, explained', body: 'Styles, ideas and the architects behind them, explained by the principles that make them work.' },
      ],
      meetLuna: {
        overline: 'Meet Luna',
        anchor: 'meet-luna',
        headline: 'An architect who listens before she draws.',
        body: 'Luna is here to think with you: how your family lives, what you love, what you’re unsure of. She has a point of view and shows her reasoning. She never takes the pen out of your hand.',
        conversation: [
          { role: 'family', text: 'We’re thinking about a four-bedroom home. Where do we begin?' },
          { role: 'luna', text: 'Before choosing rooms, I’d learn how you spend time together. Do you want one large family hub, or several spaces where people can be together and apart? That choice will shape the layout.' },
          { role: 'family', text: 'Together, mostly. But we like modern houses, and they often feel too cold.' },
          { role: 'luna', text: 'Then I’d explore warm contemporary rather than strict minimalism: simple forms, natural textures and intimate gathering areas. Are there materials or homes you’ve seen that feel welcoming?' },
        ],
        vision: [
          { title: 'Four bedrooms', status: 'Candidate requirement' },
          { title: 'One shared family hub', status: 'Leaning this way' },
          { title: 'Warm contemporary', status: 'Direction to explore' },
          { title: 'Current style', status: 'Not yet known' },
        ],
        points: [
          { title: 'She asks before she answers.', body: 'Good architecture starts with how you live, not with a style quiz.' },
          { title: 'She has opinions, and shows her reasoning.', body: 'Recommendations come with the reasons behind them and the references she used.' },
          { title: 'She remembers.', body: 'Come back in a week and pick up exactly where you left off.' },
        ],
        note: 'Illustrative conversation',
      },
      howItWorks: {
        overline: 'How it works',
        anchor: 'how-it-works',
        headline: 'There’s no right order. Start anywhere.',
        steps: [
          { number: '01', title: 'Talk.', body: 'Tell Luna what’s on your mind: a question, a worry, a picture you love. No project, no questionnaire.' },
          { number: '02', title: 'Watch your vision take shape.', body: 'As you talk, the important things are kept: what you prefer, what you’ve decided, what’s still open.' },
          { number: '03', title: 'Discover.', body: 'Explore architectural styles, ideas worth knowing and the architects behind them. Every page can be discussed with Luna.' },
          { number: '04', title: 'Shape it, if you choose.', body: 'Turn your vision into a floor plan and a 3D home. Point at a room and say what should change. Undo anything.' },
          { number: '05', title: 'Experience and share.', body: 'Walk through your home, photograph it, and gather the story into a presentation for your family or your architect.' },
        ],
        closing: 'Stop at any step. A conversation that never becomes a floor plan is still a complete result.',
      },
      ways: {
        overline: 'When you’re ready to design',
        headline: 'One home. Three ways to change it. Four ways to see it.',
        ways: [
          { icon: 'studio', title: 'Draw.', body: 'Move a wall, enlarge a room, open a doorway, with your own hands.' },
          { icon: 'compass', title: 'Point and chat.', body: 'Tap the kitchen and say “make it larger.” Luna works on that room, right there.' },
          { icon: 'sparkle', title: 'Ask Luna.', body: '“Could the bathroom move away from the kitchen?” She explores it with you before anything changes.' },
        ],
        views: ['Plan', '3D', 'Walk', 'Photo'],
        caption: 'The same home in every view. Change it in one, see it in all.',
        note: 'Undo anything. Save versions. Nothing changes without you.',
      },
      families: {
        overline: 'For families',
        headline: 'Built for the way families actually decide.',
        cards: [
          { title: 'Everyone’s voice, kept.', body: '“I want the kitchen completely open.” “I want to shut it off when I’m cooking.” Luna keeps both, and finds the alternatives in between.' },
          { title: 'Decisions that last, not shackles.', body: 'What you decide is remembered. What you change your mind about is simply changed.' },
          { title: 'Come back any time.', body: 'A conversation can pause for a month and pick up in a sentence.' },
          { title: 'What you protect stays protected.', body: 'If you say a wall must stay, it stays. Luna says so before suggesting anything that would touch it.' },
          { title: 'Feet or metres.', body: 'Say it the way you think it. Everything stays consistent.' },
        ],
      },
      promises: {
        overline: 'Our promises',
        headline: 'What we promise. And what we don’t.',
        items: [
          { title: 'Nothing is called your house unless it is.', body: 'Concept imagery is labelled as concept imagery. Views of your home come from your actual design.' },
          { title: 'We show our sources.', body: 'When Luna recommends something, you can see where the idea came from.' },
          { title: 'Concept design, not permits.', body: 'The Fun Build helps you arrive at a professional’s door with a clear brief and an editable concept. It is not engineering, code review or a building permit.' },
          { title: 'Your conversations are yours.', body: 'Private to your family unless you choose to share something, and then only what you choose.' },
        ],
      },
      audiences: {
        overline: 'Who it’s for',
        headline: 'Whatever “home” means right now.',
        cards: [
          { title: 'Building new.', body: 'From the first idea to a concept you can stand inside.' },
          { title: 'Buying.', body: 'Talk through what a house could become before you commit.' },
          { title: 'The home you have.', body: 'Reimagine the rooms you live in, starting from how you use them.' },
          { title: 'One room.', body: 'A kitchen, a loft, a garden room. Small questions deserve good answers too.' },
          { title: 'With your architect.', body: 'Bring your vision, your decisions and your reasons to the people who will build it.' },
        ],
      },
      handoff: {
        overline: 'The handoff',
        headline: 'Arrive prepared.',
        body: 'When it’s time to work with professionals, you’ll bring more than a mood board: a vision in plain words, the decisions you made and why, a concept plan and 3D home, and an honest list of what’s still open.',
        cta: { label: 'Create your space ↗', href: '/register?next=%2Fprojects' },
        cover: {
          eyebrow: 'Sample project · Garden Gable House · Concept 01',
          title: 'The home you imagined. The design you built together.',
          body: 'Warm contemporary. Garden-centered. Designed around gathering and belonging.',
          media: media('garden-gable-dusk'),
        },
      },
      faq: {
        overline: 'Questions families ask',
        headline: 'Before you begin.',
        items: [
          { question: 'Do I need to know what I want?', answer: 'No. One idea is enough, and “I’m not sure” is a fine first message. If you already know exactly what you want, say that too: “a modern 70 by 30 foot single-storey home” is a perfectly good place to start.' },
          { question: 'Do I have to make a floor plan?', answer: 'No. You can talk, decide and save your vision without ever drawing anything. The plan and 3D home are there when you want them.' },
          { question: 'Is Luna an architect?', answer: 'Luna is an architectural collaborator for concept design. She is not a licensed professional, and The Fun Build is not a substitute for one. For structure, permits and local rules you’ll work with qualified people, and you’ll arrive with a far better brief.' },
          { question: 'Can I bring photos and plans I love?', answer: 'Yes. Share inspiration and Luna will talk about what makes it work. What you share stays private to your family.' },
          { question: 'Who can see our conversations?', answer: 'Your family and the people you invite. Nothing is shared or published unless you choose to share it.' },
          { question: 'Can my partner join in?', answer: 'Yes. The Fun Build is made for a family gathered around one screen, or several. Different opinions are kept as different opinions.' },
          { question: 'What does it cost?', answer: 'Starting is free. Explore with Luna, build your vision and decide later.' },
        ],
      },
      closing: {
        title: 'From a thought to a place.',
        body: 'Where thoughtful conversation becomes a home designed around you.',
        primary: { label: 'Talk with Luna   ↗', href: '/register' },
        secondary: { label: 'Create my space ↗', href: '/register' },
        media: media('garden-gable-evening'),
      },
      footer: {
        columns: [
          { title: 'Product', links: [{ label: 'Meet Luna', href: '#meet-luna' }] },
          { title: 'Account', links: [{ label: 'Sign in', href: '/login' }, { label: 'Create my space', href: '/register' }] },
          { title: 'Promises', links: [{ label: 'What we promise', href: '#promises' }, { label: 'Questions families ask', href: '#faq' }] },
        ],
        legal: 'Architectural guidance is not a substitute for professional verification.',
        copyright: '© the fun build',
      },
    },
    provenance: fixtureProvenance('Landing page content (UX1)'),
  });
}
