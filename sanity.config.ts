// Sanity Studio settings. The Studio is the editing screen at /studio where
// products, categories and bundles are added and changed.
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { dataset, projectId, apiVersion } from './sanity/env';
import { schemaTypes } from './sanity/schemaTypes';
import { structure } from './sanity/structure';
import { starterCatalogTool } from './sanity/tools/StarterCatalogTool';

export default defineConfig({
  name: 'latitude-maps',
  title: 'Latitude Maps',
  projectId,
  dataset,
  plugins: [
    structureTool({ title: 'Content', structure }),
    starterCatalogTool(),
    // "Vision" lets developers test data queries. Hidden in production builds.
    ...(import.meta.env.DEV ? [visionTool({ defaultApiVersion: apiVersion })] : []),
  ],
  document: {
    // Site settings can't be deleted or duplicated; orders can't be duplicated.
    actions: (prev, { schemaType }) => {
      if (schemaType === 'siteSettings') return prev.filter((a) => !['delete', 'duplicate', 'unpublish'].includes(a.action ?? ''));
      if (schemaType === 'inquiry') return prev.filter((a) => !['duplicate'].includes(a.action ?? ''));
      if (schemaType === 'order') return prev.filter((a) => !['duplicate', 'publish', 'unpublish'].includes(a.action ?? ''));
      return prev;
    },
  },
  schema: {
    types: schemaTypes,
    // "New product" opened from inside a category starts with that category filled in.
    // Orders and wholesale inquiries are created by the site and there's only one Site settings page,
    // so neither appears in the "Create new" menu.
    templates: (prev) => [
      ...prev.filter((t) => !['siteSettings', 'order', 'inquiry'].includes(t.schemaType)),
      {
        id: 'product-in-category',
        title: 'Product in this category',
        schemaType: 'product',
        parameters: [{ name: 'categoryId', type: 'string' }],
        value: (params: { categoryId: string }) => ({
          category: { _type: 'reference', _ref: params.categoryId.replace(/^drafts\./, '') },
        }),
      },
    ],
  },
});
