import { RichText } from '@payloadcms/richtext-lexical/react'

import type { Page } from '@/payload-types'

export function RichTextBlock({ data }: { data: Page['body'] | null | undefined }) {
  if (!data) return null
  return (
    <div className="prose-csit">
      <RichText data={data} />
    </div>
  )
}
