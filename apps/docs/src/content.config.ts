import { docsSchema } from '@astrojs/starlight/schema';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

// The pages live at the repository root, where the agents read them. The glob
// loader points at them from here instead of copying them, so one file feeds
// both the source of truth and the site.
export const collections = {
    docs: defineCollection({
        loader: glob({ base: '../../docs', pattern: '**/*.{md,mdx}' }),
        schema: docsSchema(),
    }),
};
