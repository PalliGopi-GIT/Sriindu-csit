import type { GlobalConfig } from 'payload'

import { anyone, isAdmin } from '@/access'
import { revalidateSiteSettings } from '@/payload/hooks/revalidateContent'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  admin: {
    group: 'Configuration',
  },
  access: {
    read: anyone,
    update: isAdmin,
  },
  hooks: {
    afterChange: [revalidateSiteSettings],
  },
  fields: [
    ...(['News', 'Faculty', 'Staff', 'Resources'] as const).map((section) => ({
      name: 'usePublished' + section,
      type: 'checkbox' as const,
      defaultValue: false,
      label: 'Use published ' + section.toLowerCase() + ' in the original layout',
      admin: {
        description:
          'Enable after reviewing the published collection. An empty collection shows an empty section.',
      },
    })),
    {
      name: 'departmentName',
      type: 'text',
      defaultValue: 'Department of Computer Science & Information Technology',
      required: true,
    },
    {
      name: 'collegeName',
      type: 'text',
      defaultValue: 'Sri Indu College of Engineering & Technology',
      required: true,
    },
    {
      name: 'canonicalBaseUrl',
      type: 'text',
      defaultValue: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      required: true,
      admin: {
        readOnly: true,
        description:
          'Deprecated informational field; this value is not read by the application. ' +
          'Configure the public origin per deployment with NEXT_PUBLIC_SITE_URL.',
      },
    },
    {
      name: 'contactEmail',
      type: 'email',
      admin: { description: 'Publish only after the department confirms the address.' },
    },
    {
      name: 'contactPhone',
      type: 'text',
      admin: { description: 'Publish only after the department confirms the number.' },
    },
    {
      name: 'address',
      type: 'textarea',
      admin: { description: 'Publish only after the department confirms the address.' },
    },
  ],
}
