// The left-hand menu in the Studio's Content tab.
import { ComponentIcon } from '@sanity/icons/Component';
import { PackageIcon } from '@sanity/icons/Package';
import { TagIcon } from '@sanity/icons/Tag';
import type { StructureResolver } from 'sanity/structure';
import { apiVersion } from './env';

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
    ]);
