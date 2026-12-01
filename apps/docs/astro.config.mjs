import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
import { defineConfig } from 'astro/config';

const base = '/planning-poker';

// Starlight serves one route per page, while the pages link to each other with
// relative `.md` paths so they stay usable straight from the tree. Rewrite
// those links to absolute site routes: relative ones would resolve under the
// current page's route and miss the flat page.
function absoluteDocumentationLinks() {
    const relativePage = /^\.\/((?:[\w-]+\/)*[\w-]+)\.mdx?(#.*)?$/;
    function walk(node) {
        if (node.type === 'link' && typeof node.url === 'string') {
            const match = relativePage.exec(node.url);
            if (match) {
                const [, slug, hash = ''] = match;
                node.url = slug === 'index' ? `${base}/${hash}` : `${base}/${slug}/${hash}`;
            }
        }
        if (Array.isArray(node.children)) node.children.forEach(walk);
    }
    return (tree) => walk(tree);
}

// The human rendering of `docs/`: the content collection reads the pages where
// the agents read them (`../../docs`), and merging to main publishes them to
// GitHub Pages. Nothing is authored here.
export default defineConfig({
    base,
    markdown: { remarkPlugins: [absoluteDocumentationLinks] },
    integrations: [
        starlight({
            sidebar: [
                {
                    items: [
                        { slug: 'hosting-a-session', label: 'Hosting a session' },
                        { slug: 'joining-a-session', label: 'Joining a session' },
                        { slug: 'roles-and-permissions', label: 'Roles and permissions' },
                        { slug: 'voting-and-results', label: 'Voting and results' },
                        {
                            slug: 'session-summary-and-export',
                            label: 'Session summary and export',
                        },
                        { slug: 'troubleshooting', label: 'Troubleshooting' },
                    ],
                    label: 'Using a session',
                },
                {
                    items: [
                        { slug: 'architecture-overview', label: 'Architecture overview' },
                        { slug: 'real-time-protocol', label: 'Real-time protocol' },
                        { slug: 'security-model', label: 'Security model' },
                        { slug: 'limits-and-ceilings', label: 'Limits and ceilings' },
                    ],
                    label: 'How it works',
                },
                {
                    items: [
                        { slug: 'deploy-with-docker', label: 'Deploy with Docker' },
                        { slug: 'hosted-test-deployment', label: 'Hosted test deployment' },
                        { slug: 'operations-runbook', label: 'Operations runbook' },
                    ],
                    label: 'Running it',
                },
                {
                    items: [
                        { slug: 'onboarding', label: 'Onboarding' },
                        { slug: 'visual-theme', label: 'Visual theme' },
                        { slug: 'testing-strategy', label: 'Testing strategy' },
                        { slug: 'adding-a-language', label: 'Adding a language' },
                        { slug: 'decisions', label: 'Decisions' },
                        { slug: 'requirements-trace', label: 'Requirements trace' },
                    ],
                    label: 'Building it',
                },
                {
                    items: [
                        { slug: 'security-review', label: 'Security review' },
                        { slug: 'regression-playbook', label: 'Regression playbook' },
                        { slug: 'test-plan', label: 'Test plan' },
                    ],
                    label: 'Deep dives',
                },
            ],
            title: 'PlanItPoker',
        }),
        mermaid({ autoTheme: true }),
    ],
    site: 'https://brunoanhaia.github.io',
});
