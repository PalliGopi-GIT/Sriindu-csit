import Link from 'next/link'
import { MediaImage } from '@/components/public/MediaImage'
import { mediaUrl } from '@/lib/media'
import type { Faculty, Resource, Staff } from '@/payload-types'

export function DirectoryCard({ person, faculty }: { person: Faculty | Staff; faculty?: boolean }) {
  return (
    <div className="faculty-card">
      <div className="faculty-img-box">
        {mediaUrl(person.photo) ? <MediaImage media={person.photo} alt={person.name} /> :
          <div className="faculty-avatar-placeholder">{person.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('')}</div>}
      </div>
      <h3>{faculty ? <Link href={'/faculty/' + person.slug}>{person.name}</Link> : person.name}</h3>
      <p className="qualification">{'qualifications' in person ? person.qualifications : 'staffId' in person && person.staffId ? 'Staff ID: ' + person.staffId : ''}</p>
      <span className="designation-badge">{person.designation}</span>
      <div className="faculty-details">
        {'joinedOn' in person && person.joinedOn ? <p><strong>Joining Date:</strong> {new Date(person.joinedOn).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</p> : null}
        {'role' in person && person.role ? <p><strong>Role:</strong> {person.role}</p> : null}
        {person.emailApproved && person.email ? <a href={'mailto:' + person.email}><i className="fa-solid fa-envelope" /> {person.email}</a> : null}
      </div>
    </div>
  )
}

const resourceChips = {
  notes: ['notes', 'Notes'], question_paper: ['qbank', 'Q-Bank'], previous_papers: ['prev-papers', 'Prev Papers'],
  lab_manual: ['manual', 'Lab Manual'], timetable: ['notes', 'Timetable'], academic_calendar: ['notes', 'Calendar'],
  syllabus: ['notes', 'Syllabus'], other: ['notes', 'Resource'],
} as const

export function ResourceRows({ resources }: { resources: Resource[] }) {
  const subjects = new Map<string, Resource[]>()
  for (const row of resources) {
    const name = typeof row.subject === 'object' && row.subject ? row.subject.name : row.title
    subjects.set(name, [...(subjects.get(name) ?? []), row])
  }
  return Array.from(subjects, ([name, rows]) => (
    <div className="subject-row-entry" key={name}>
      <h4>{name}</h4>
      <div className="resource-badge-chips-row">
        {rows.map(row => {
          const href = mediaUrl(row.file) ?? row.externalUrl
          const [style, label] = resourceChips[row.type]
          return href ? <a key={row.id} className={'chip-link ' + style} href={href} target="_blank" rel="noreferrer" title={row.title}>{label}</a> : null
        })}
        <button className="chip-link igris" data-igris-subject={name} data-igris-year={rows[0].year} data-igris-semester={rows[0].semester}><i className="fa-solid fa-robot" /> Ask IGRIS</button>
      </div>
    </div>
  ))
}
