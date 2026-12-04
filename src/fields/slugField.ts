import type { Field } from 'payload'

import { isReservedSlug, isValidSlug, slugify } from '@/lib/slug'

type SlugFieldOptions = {
  /** Field used to derive a missing slug, usually `title` or `name`. */
  source?: string
  /** Pages live at the root and may deliberately reuse a reserved route name. */
  allowReserved?: boolean
}

/**
 * Shared slug field. A missing value is derived from the source field before
 * validation; anything that survives validation is a stable, lowercase URL
 * segment. Reserved application routes are rejected unless the collection is
 * explicitly allowed to own one (root-level pages).
 */
export function slugField({
  source = 'title',
  allowReserved = false,
}: SlugFieldOptions = {}): Field {
  return {
    name: 'slug',
    type: 'text',
    required: true,
    unique: true,
    index: true,
    admin: { description: 'Stable, lowercase URL slug. Changing it changes the public URL.' },
    hooks: {
      beforeValidate: [
        ({ data, value }) => {
          if (typeof value === 'string' && value.trim().length > 0) return value.trim()
          const candidate = data?.[source]
          return typeof candidate === 'string' ? slugify(candidate) : value
        },
      ],
    },
    validate: (value: unknown) => {
      if (typeof value !== 'string') return 'A slug is required.'
      if (!isValidSlug(value)) {
        return 'Slug must be 2–80 characters of lowercase letters, numbers and single hyphens.'
      }
      if (!allowReserved && isReservedSlug(value)) {
        return `Slug "${value}" is reserved by the application.`
      }
      return true
    },
  }
}
