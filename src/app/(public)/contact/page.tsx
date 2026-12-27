import type { Metadata } from 'next'

import { ContactView } from '@/components/public/legacy/views/ContactView'

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Address, phone numbers and email contacts for the Department of CSIT, Sri Indu College of Engineering and Technology.',
  alternates: { canonical: '/contact' },
}

export default function ContactPage() {
  return <ContactView />
}
