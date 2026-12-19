// "Get started" tab in the Studio: one button that creates the starting
// categories and draft products. It uses your own Sanity login, so no secret
// key is needed. Safe to press more than once: anything that already exists
// (published or draft) is skipped, never overwritten.
import { useState } from 'react';
import { RocketIcon } from '@sanity/icons/Rocket';
import { Box, Button, Card, Container, Heading, Stack, Text } from '@sanity/ui';
import { definePlugin, useClient } from 'sanity';
import { apiVersion } from '../env';
import { starterCategories, starterProducts } from '../seed/starterCatalog';

type Status =
  | { state: 'idle' }
  | { state: 'working' }
  | { state: 'done'; created: string[]; skipped: string[] }
  | { state: 'error'; message: string };

function StarterCatalogTool() {
  const client = useClient({ apiVersion });
  const [status, setStatus] = useState<Status>({ state: 'idle' });

  async function createCatalog() {
    setStatus({ state: 'working' });
    try {
      // Find which documents already exist, as published or draft.
      const ids = [...starterCategories.map((c) => c.id), ...starterProducts.map((p) => p.id)];
      const allIds = ids.flatMap((id) => [id, `drafts.${id}`]);
      const existing: string[] = await client.fetch('*[_id in $ids]._id', { ids: allIds });
      const exists = (id: string) => existing.includes(id) || existing.includes(`drafts.${id}`);

      const created: string[] = [];
      const skipped: string[] = [];
      const tx = client.transaction();

      for (const c of starterCategories) {
        if (exists(c.id)) {
          skipped.push(`Category: ${c.name}`);
          continue;
        }
        tx.createIfNotExists({
          _id: c.id,
          _type: 'category',
          name: c.name,
          slug: { _type: 'slug', current: c.slug },
          sortOrder: c.sortOrder,
          comingSoon: 'comingSoon' in c ? c.comingSoon : false,
        });
        created.push(`Category: ${c.name}`);
      }

      starterProducts.forEach((p, index) => {
        if (exists(p.id)) {
          skipped.push(p.name);
          return;
        }
        tx.createIfNotExists({
          _id: `drafts.${p.id}`,
          _type: 'product',
          name: p.name,
          slug: { _type: 'slug', current: p.slug },
          category: { _type: 'reference', _ref: p.category },
          price: p.price,
          inStock: true,
          featured: false,
          sortOrder: (index + 1) * 10,
        });
        created.push(p.name);
      });

      if (created.length > 0) await tx.commit();
      setStatus({ state: 'done', created, skipped });
    } catch (err) {
      setStatus({ state: 'error', message: err instanceof Error ? err.message : String(err) });
    }
  }

  return (
    <Container width={1} padding={5}>
      <Stack gap={5}>
        <Heading as="h1" size={3}>
          Get started
        </Heading>
        <Text muted size={2}>
          This adds your 6 shop categories (US States, Countries, National Parks, Peaks &amp; Trails, Cities and
          Gifts) and {starterProducts.length} products with their names, prices and old Shopify web addresses.
        </Text>
        <Text muted size={2}>
          Products are created as <strong>drafts</strong>, so nothing shows on the site until you add photos and
          press <strong>Publish</strong>. It&apos;s safe to press the button again: anything that already exists is
          left alone.
        </Text>

        <Box>
          <Button
            icon={RocketIcon}
            text={status.state === 'working' ? 'Creating…' : 'Create starter catalog'}
            tone="primary"
            fontSize={2}
            padding={4}
            disabled={status.state === 'working'}
            onClick={createCatalog}
          />
        </Box>

        {status.state === 'done' && (
          <Card padding={4} radius={2} tone={status.created.length ? 'positive' : 'transparent'} border>
            <Stack gap={3}>
              <Text weight="semibold">
                {status.created.length
                  ? `Done! Created ${status.created.length} item${status.created.length === 1 ? '' : 's'}.`
                  : 'Everything already exists — nothing new to create.'}
              </Text>
              {status.created.length > 0 && <Text size={1}>{status.created.join(', ')}</Text>}
              {status.skipped.length > 0 && (
                <Text size={1} muted>
                  Already there, left alone: {status.skipped.join(', ')}
                </Text>
              )}
              <Text size={1} muted>
                Open <strong>Products</strong> in the left menu of the Content tab to add photos and descriptions.
              </Text>
            </Stack>
          </Card>
        )}

        {status.state === 'error' && (
          <Card padding={4} radius={2} tone="critical" border>
            <Stack gap={3}>
              <Text weight="semibold">Something went wrong</Text>
              <Text size={1}>{status.message}</Text>
              <Text size={1} muted>
                Nothing was half-created: it&apos;s all or nothing. Check you&apos;re logged in with an account that
                can edit this project, then try again.
              </Text>
            </Stack>
          </Card>
        )}
      </Stack>
    </Container>
  );
}

export const starterCatalogTool = definePlugin({
  name: 'latitude-starter-catalog',
  tools: [
    {
      name: 'get-started',
      title: 'Get started',
      icon: RocketIcon,
      component: StarterCatalogTool,
    },
  ],
});
