import { redirect } from 'next/navigation'

/**
 * The legacy navigation linked to #/faculty-publications, but no such view
 * ever existed: renderPage() fell back to Home. A redirect keeps the same
 * user-visible behaviour until verified publication data is supplied.
 */
export default function FacultyPublicationsPage() {
  redirect('/')
}
