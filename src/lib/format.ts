const dateFormatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options })

export function formatDate(
  value: string | Date | null | undefined,
  style: 'short' | 'long' = 'short',
): string {
  if (!value) return 'Date not recorded'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date not recorded'
  return dateFormatter(
    style === 'long'
      ? { day: 'numeric', month: 'long', year: 'numeric' }
      : { day: 'numeric', month: 'short', year: 'numeric' },
  ).format(date)
}

export function formatDateRange(
  start: string | Date | null | undefined,
  end: string | Date | null | undefined,
): string {
  if (!start) return 'Date not recorded'
  if (!end) return formatDate(start)
  const startDate = start instanceof Date ? start : new Date(start)
  const endDate = end instanceof Date ? end : new Date(end)
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return formatDate(start)
  }
  if (startDate.toDateString() === endDate.toDateString()) return formatDate(start)
  return `${formatDate(start)} – ${formatDate(end)}`
}

export function humanize(value: string | null | undefined): string {
  if (!value) return ''
  return value.replace(/[_-]+/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase())
}

export function formatNumber(value: number | null | undefined): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return 'Not recorded'
  return new Intl.NumberFormat('en-IN').format(value)
}
