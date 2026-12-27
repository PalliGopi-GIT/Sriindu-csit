'use client'

import { useEffect } from 'react'

/**
 * Warn before unsaved work is discarded. A reload or tab close uses the native
 * prompt. Clicking another portal screen while the form is dirty is intercepted
 * once, so a stepper link cannot silently throw the edits away. Links that open
 * a new tab are left alone.
 */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const target = event.target
      const anchor = target instanceof Element ? target.closest('a') : null
      if (!anchor) return
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return
      }
      let url: URL
      try {
        url = new URL(href, window.location.href)
      } catch {
        return
      }
      if (url.origin !== window.location.origin) return
      if (url.pathname + url.search === window.location.pathname + window.location.search) return
      if (window.confirm('You have unsaved changes. Leave this screen and discard them?')) return
      event.preventDefault()
      event.stopPropagation()
    }
    window.addEventListener('beforeunload', handler)
    document.addEventListener('click', click, true)
    return () => {
      window.removeEventListener('beforeunload', handler)
      document.removeEventListener('click', click, true)
    }
  }, [dirty])
}
