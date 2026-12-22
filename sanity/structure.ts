// The left-hand menu in the Studio's Content tab.
import { BasketIcon } from '@sanity/icons/Basket';
import { CogIcon } from '@sanity/icons/Cog';
import { ComponentIcon } from '@sanity/icons/Component';
import { EnvelopeIcon } from '@sanity/icons/Envelope';
import { DocumentTextIcon } from '@sanity/icons/DocumentText';
import { PlayIcon } from '@sanity/icons/Play';
import { PackageIcon } from '@sanity/icons/Package';
import { TagIcon } from '@sanity/icons/Tag';
import type { StructureResolver } from 'sanity/structure';
import { apiVersion } from './env';
import { SITE_SETTINGS_ID } from './schemaTypes/siteSettings';

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.listItem()
        .title('Products')
        .icon(PackageIcon)
        .child(
          S.list()
            .title('Products')
            .items([
              S.listItem()
                .title('All products')
                .icon(PackageIcon)
                .child(
                  S.documentTypeList('product')
                    .title('All products')
                    .defaultOrdering([{ field: 'sortOrder', direction: 'asc' }]),
                ),
              S.listItem()
                .title('By category')
                .icon(TagIcon)
                .child(
                  S.documentTypeList('category')
                    .title('Pick a category')
                    .defaultOrdering([{ field: 'sortOrder', direction: 'asc' }])
                    .child((categoryId) =>
                      S.documentList()
                        .title('Products')
                        .apiVersion(apiVersion)
                        .schemaType('product')
                        .filter('_type == "product" && category._ref == $categoryId')
                        .params({ categoryId: categoryId.replace(/^drafts\./, '') })
                        .defaultOrdering([{ field: 'sortOrder', direction: 'asc' }])
                        .initialValueTemplates([
                          S.initialValueTemplateItem('product-in-category', { categoryId }),
                        ]),
                    ),
                ),
              S.listItem()
                .title('Featured on homepage')
                .child(
                  S.documentList()
                    .title('Featured')
                    .apiVersion(apiVersion)
                    .schemaType('product')
                    .filter('_type == "product" && featured == true'),
                ),
              S.listItem()
                .title('Sold out')
                .child(
                  S.documentList()
                    .title('Sold out')
                    .apiVersion(apiVersion)
                    .schemaType('product')
                    .filter('_type == "product" && inStock == false'),
                ),
            ]),
        ),
      S.listItem()
        .title('Categories')
        .icon(TagIcon)
        .child(
          S.documentTypeList('category')
            .title('Categories')
            .defaultOrdering([{ field: 'sortOrder', direction: 'asc' }]),
        ),
      S.listItem()
        .title('Bundles')
        .icon(ComponentIcon)
        .child(S.documentTypeList('bundle').title('Bundles')),
      S.listItem()
        .title('Field Notes')
        .icon(DocumentTextIcon)
        .child(
          S.documentTypeList('post')
            .title('Field Notes')
            .defaultOrdering([{ field: 'publishedAt', direction: 'desc' }]),
        ),
      S.listItem()
        .title('Videos')
        .icon(PlayIcon)
        .child(
          S.documentTypeList('socialPost')
            .title('Videos')
            .defaultOrdering([{ field: 'publishedAt', direction: 'desc' }]),
        ),
      S.divider(),
      // Paid orders, added automatically after each sale. Private: stored under "orders.".
      S.listItem()
        .title('Orders')
        .icon(BasketIcon)
        .child(
          S.documentList()
            .title('Orders')
            .apiVersion(apiVersion)
            .schemaType('order')
            .filter('_type == "order"')
            .defaultOrdering([{ field: 'createdAt', direction: 'desc' }])
            .canHandleIntent(() => false),
        ),
      // Sent from the form on /wholesale. Private: stored under "inquiries.".
      S.listItem()
        .title('Wholesale inquiries')
        .id('inquiries')
        .icon(EnvelopeIcon)
        .child(
          S.documentList()
            .title('Wholesale inquiries')
            .apiVersion(apiVersion)
            .schemaType('inquiry')
            .filter('_type == "inquiry"')
            .defaultOrdering([{ field: 'submittedAt', direction: 'desc' }])
            .canHandleIntent(() => false),
        ),
      // There's only ever one Site settings page.
      S.listItem()
        .title('Site settings')
        .icon(CogIcon)
        .id(SITE_SETTINGS_ID)
        .child(S.document().schemaType('siteSettings').documentId(SITE_SETTINGS_ID).title('Site settings')),
    ]);
