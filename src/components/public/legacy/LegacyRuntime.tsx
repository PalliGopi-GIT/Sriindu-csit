'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Ports the legacy script.js behaviours onto the server-rendered pages using
 * event delegation, so the legacy markup can stay untouched and no inline
 * handlers are needed (the CSP forbids them).
 *
 * Covered: data-nav / data-igris navigation, semester accordions, media
 * carousels, video controls, faculty + notes search, gallery filters, animated
 * counters, scroll reveal, news bar and the scroll-to-top button.
 */
export function LegacyRuntime() {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const disposers: Array<() => void> = []
    const on = <K extends keyof DocumentEventMap>(
      target: Document | Window | Element,
      type: K | string,
      handler: EventListenerOrEventListenerObject,
      options?: AddEventListenerOptions,
    ) => {
      target.addEventListener(type, handler, options)
      disposers.push(() => target.removeEventListener(type, handler, options))
    }

    /* ---------------------------------------------------------------- */
    /* Navigation + subject context                                     */
    /* ---------------------------------------------------------------- */
    const onClick = (event: Event) => {
      const target = event.target as HTMLElement | null
      if (!target) return

      const navTrigger = target.closest<HTMLElement>('[data-nav]')
      if (navTrigger) {
        event.preventDefault()
        router.push(navTrigger.dataset.nav || '/')
        return
      }

      const igrisTrigger = target.closest<HTMLElement>('[data-igris-subject]')
      if (igrisTrigger) {
        event.preventDefault()
        const params = new URLSearchParams({
          year: igrisTrigger.dataset.igrisYear || '',
          semester: igrisTrigger.dataset.igrisSemester || '',
          subject: igrisTrigger.dataset.igrisSubject || '',
        })
        router.push(`/igris?${params.toString()}`)
        return
      }

      const accordion = target.closest<HTMLElement>('[data-accordion]')
      if (accordion) {
        event.preventDefault()
        toggleAccordion(accordion.dataset.accordion || '')
        return
      }

      const audioButton = target.closest<HTMLElement>('[data-video-audio]')
      if (audioButton) {
        event.preventDefault()
        toggleSliderAudio(audioButton)
        return
      }

      const skipButton = target.closest<HTMLElement>('[data-video-skip]')
      if (skipButton) {
        event.preventDefault()
        skipVideo(skipButton, Number(skipButton.dataset.videoSkip || 0))
        return
      }

      const filterChip = target.closest<HTMLElement>('.filter-chip')
      if (filterChip) {
        applyGalleryFilter(filterChip)
      }
    }
    on(document, 'click', onClick)

    /* ---------------------------------------------------------------- */
    /* Search boxes                                                     */
    /* ---------------------------------------------------------------- */
    const facultySearch = document.getElementById('facultySearch') as HTMLInputElement | null
    if (facultySearch) {
      const handler = () => filterFaculty(facultySearch.value)
      on(facultySearch, 'input', handler)
      on(facultySearch, 'keyup', handler)
    }

    const notesSearch = document.getElementById('notesSearch') as HTMLInputElement | null
    if (notesSearch) {
      const handler = () => filterNotes(notesSearch.value)
      on(notesSearch, 'input', handler)
      on(notesSearch, 'keyup', handler)
    }

    /* ---------------------------------------------------------------- */
    /* On-demand slide loading (AD-12 decision B)                        */
    /* ---------------------------------------------------------------- */
    /*
     * Both carousels render every slide at once: `.hero-slide` and `.gal-slide`
     * are `position: absolute` inside a fixed-size box, so all of the images
     * overlap the viewport and `loading="lazy"` never defers any of them — the
     * browser fetches the entire set on first paint. On the home page that is
     * five hero photos (≈1.05 MB at 960w) instead of the one actually visible,
     * plus roughly a dozen gallery photos.
     *
     * The deferral is done at build time, not here: `prepare-deploy` writes the
     * inactive slides with `data-src`/`data-srcset` and no `src` at all, so the
     * preload scanner never sees a URL for them. Stripping `src` from an effect
     * would be too late — the request has already been issued by then.
     *
     * This function only promotes a slide: it moves `data-src` to `src`. Markup,
     * CSS and the cross-fade are untouched, so the composed frame is identical;
     * the only change is *when* each file is requested.
     */
    const hydrate = (slide: HTMLElement) => {
      /* `<picture>` candidates are deferred alongside the fallback `<img>`:
         promoting only the image would leave the AVIF/WebP `<source>` URLs in
         `srcSet`, which the browser would keep requesting for hidden slides. */
      const picture = slide.closest('picture')
      if (picture) {
        picture.querySelectorAll<HTMLSourceElement>('source[data-srcset]').forEach((source) => {
          const srcSet = source.getAttribute('data-srcset')
          source.removeAttribute('data-srcset')
          if (srcSet) source.setAttribute('srcset', srcSet)
        })
      }
      const src = slide.getAttribute('data-src')
      if (!src) return
      const srcSet = slide.getAttribute('data-srcset')
      slide.removeAttribute('data-src')
      slide.removeAttribute('data-srcset')
      if (srcSet) slide.setAttribute('srcset', srcSet)
      slide.setAttribute('src', src)
    }

    /* ---------------------------------------------------------------- */
    /* Hero slider                                                      */
    /* ---------------------------------------------------------------- */
    const heroSlides = Array.from(document.querySelectorAll<HTMLElement>('.hero-slide'))
    if (heroSlides.length > 0) {
      let heroIndex = Math.max(
        0,
        heroSlides.findIndex((slide) => slide.classList.contains('active')),
      )
      // The visible slide is promoted now; the next one is promoted before the
      // timer reaches it, so the 1.2 s opacity transition never fades into an
      // empty box. Nothing further than one step away is requested.
      hydrate(heroSlides[heroIndex])
      const prefetchHero = (index: number) => {
        const slide = heroSlides[(index + 1) % heroSlides.length]
        if (slide) hydrate(slide)
      }
      prefetchHero(heroIndex)
      const showHero = (index: number) => {
        heroIndex = (index + heroSlides.length) % heroSlides.length
        heroSlides.forEach((slide, i) => slide.classList.toggle('active', i === heroIndex))
        hydrate(heroSlides[heroIndex])
        prefetchHero(heroIndex)
      }
      // Honour the reduced-motion preference: an auto-advancing hero is
      // motion, so it does not start for those users. A visitor who did not
      // request reduced motion also gets an explicit pause/play control (WCAG
      // 2.2.2): hover-only pausing excluded keyboard and touch users.
      const prefersReducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      let userPaused = prefersReducedMotion
      let timer = 0
      const start = () => {
        window.clearInterval(timer)
        if (!userPaused) timer = window.setInterval(() => showHero(heroIndex + 1), 5000)
      }
      const restart = () => {
        window.clearInterval(timer)
        start()
      }
      start()
      const hero = document.querySelector<HTMLElement>('.hero-wrapper')
      const next = document.getElementById('heroNext')
      const prev = document.getElementById('heroPrev')
      const heroControls = document.querySelector<HTMLElement>('.hero-controls')
      if (heroControls && !prefersReducedMotion) {
        const toggle = document.createElement('button')
        toggle.type = 'button'
        toggle.id = 'heroToggle'
        toggle.className = 'hero-arrow-btn'
        const icon = document.createElement('i')
        icon.setAttribute('aria-hidden', 'true')
        toggle.appendChild(icon)
        const syncToggle = () => {
          toggle.setAttribute(
            'aria-label',
            userPaused ? 'Play slideshow' : 'Pause slideshow',
          )
          toggle.setAttribute('aria-pressed', String(userPaused))
          icon.className = `fa-solid ${userPaused ? 'fa-play' : 'fa-pause'}`
        }
        syncToggle()
        on(toggle, 'click', () => {
          userPaused = !userPaused
          syncToggle()
          if (userPaused) window.clearInterval(timer)
          else start()
        })
        heroControls.appendChild(toggle)
        disposers.push(() => toggle.remove())
      }
      if (next) {
        on(next, 'click', () => {
          showHero(heroIndex + 1)
          restart()
        })
      }
      if (prev) {
        on(prev, 'click', () => {
          showHero(heroIndex - 1)
          restart()
        })
      }
      if (hero) {
        on(hero, 'mouseenter', () => window.clearInterval(timer))
        on(hero, 'mouseleave', () => {
          if (!userPaused) restart()
        })
      }
      disposers.push(() => window.clearInterval(timer))
    }

    /* ---------------------------------------------------------------- */
    /* Media carousels                                                  */
    /* ---------------------------------------------------------------- */
    const carousels: Array<[string, string, string]> = [
      ['class-slide', 'classNext', 'classPrev'],
      ['lib-slide', 'libNext', 'libPrev'],
      ['sem-slide', 'semNext', 'semPrev'],
      ['gal-slide', 'galNext', 'galPrev'],
    ]
    for (const [slideClass, nextId, prevId] of carousels) {
      const slides = Array.from(document.querySelectorAll<HTMLElement>(`.${slideClass}`))
      if (slides.length === 0) continue
      let index = Math.max(
        0,
        slides.findIndex((slide) => slide.classList.contains('active')),
      )
      // Same on-demand rule as the hero: the slide in view is promoted now, the
      // next one is promoted ahead of it. Build-time `data-src` means the others
      // were never requested.
      hydrate(slides[index])
      const prefetch = (target: number) => {
        const slide = slides[(target + 1) % slides.length]
        if (slide) hydrate(slide)
      }
      prefetch(index)
      const show = (target: number) => {
        index = (target + slides.length) % slides.length
        slides.forEach((slide, i) => slide.classList.toggle('active', i === index))
        hydrate(slides[index])
        prefetch(index)
        slides.forEach((slide, i) => {
          const video = (
            slide.tagName === 'VIDEO' ? slide : slide.querySelector('video')
          ) as HTMLVideoElement | null
          if (!video) return
          if (i === index) {
            void video.play().catch(() => undefined)
          } else {
            video.pause()
            video.muted = true
            if (video.readyState >= 2) video.currentTime = 0
            const button = slide.querySelector<HTMLElement>('.volume-toggle-btn')
            const icon = button?.querySelector('i')
            if (icon) icon.className = 'fa-solid fa-volume-xmark'
            if (button) button.style.background = 'rgba(15, 23, 42, 0.75)'
          }
        })
      }
      const next = document.getElementById(nextId)
      const prev = document.getElementById(prevId)
      if (next) on(next, 'click', () => show(index + 1))
      if (prev) on(prev, 'click', () => show(index - 1))
      document
        .querySelectorAll<HTMLVideoElement>('.video-slide-container video')
        .forEach((video) => {
          video.muted = true
          video.volume = 0
        })
    }

    /* ---------------------------------------------------------------- */
    /* News bar                                                         */
    /* ---------------------------------------------------------------- */
    const newsBar = document.getElementById('newsBar')
    if (newsBar) {
      if (window.sessionStorage.getItem('csitNewsBarDismissed') === 'true') {
        newsBar.style.display = 'none'
      } else {
        const items = Array.from(newsBar.querySelectorAll<HTMLElement>('.news-item'))
        if (items.length > 1) {
          let active = Math.max(
            0,
            items.findIndex((item) => item.classList.contains('active')),
          )
          const reduceMotion =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
          if (!reduceMotion) {
            const timer = window.setInterval(() => {
              items[active]?.classList.remove('active')
              active = (active + 1) % items.length
              items[active]?.classList.add('active')
            }, 4500)
            disposers.push(() => window.clearInterval(timer))
          }
        }
        const dismiss = document.getElementById('newsDismiss')
        if (dismiss) {
          on(dismiss, 'click', () => {
            newsBar.style.display = 'none'
            window.sessionStorage.setItem('csitNewsBarDismissed', 'true')
          })
        }
      }
    }

    /* ---------------------------------------------------------------- */
    /* Scroll reveal + counters                                         */
    /* ---------------------------------------------------------------- */
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const revealElements = Array.from(document.querySelectorAll<HTMLElement>('.reveal-on-scroll'))
    const counters = Array.from(
      document.querySelectorAll<HTMLElement>('.count-number[data-count]'),
    )

    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealElements.forEach((el) => el.classList.add('is-revealed'))
      counters.forEach(animateCounter)
    } else {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed')
              revealObserver.unobserve(entry.target)
            }
          }
        },
        { threshold: 0.1 },
      )
      revealElements.forEach((el) => revealObserver.observe(el))

      const counterObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              animateCounter(entry.target as HTMLElement)
              counterObserver.unobserve(entry.target)
            }
          }
        },
        { threshold: 0.2 },
      )
      counters.forEach((el) => counterObserver.observe(el))
      disposers.push(() => {
        revealObserver.disconnect()
        counterObserver.disconnect()
      })
    }

    /* ---------------------------------------------------------------- */
    /* Scroll to top                                                    */
    /* ---------------------------------------------------------------- */
    const scrollTop = document.getElementById('scrollTop')
    if (scrollTop) {
      const sync = () => {
        scrollTop.style.display = window.scrollY > 350 ? 'flex' : 'none'
      }
      sync()
      on(window, 'scroll', sync, { passive: true })
      on(scrollTop, 'click', () => {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
      })
    }

    return () => {
      for (const dispose of disposers) dispose()
    }
  }, [pathname, router])

  return null
}

/* -------------------------------------------------------------------- */
/* Legacy behaviour helpers                                              */
/* -------------------------------------------------------------------- */

function animateCounter(el: HTMLElement) {
  if (el.dataset.animated === 'true') return
  const target = Number.parseFloat(el.getAttribute('data-count') || '0')
  const suffix = el.getAttribute('data-suffix') || ''
  const prefix = el.getAttribute('data-prefix') || ''
  const duration = 1600
  const frameDuration = 1000 / 60
  const totalFrames = Math.round(duration / frameDuration)
  let frame = 0

  el.dataset.animated = 'true'
  const timer = window.setInterval(() => {
    frame += 1
    const progress = frame / totalFrames
    const eased = 1 - (1 - progress) * (1 - progress)
    el.textContent = prefix + Math.round(target * eased).toLocaleString() + suffix
    if (frame === totalFrames) {
      window.clearInterval(timer)
      el.textContent = prefix + target.toLocaleString() + suffix
    }
  }, frameDuration)
}

function toggleAccordion(panelId: string) {
  const panel = document.getElementById(panelId)
  if (!panel) return
  const card = panel.closest('.semester-accordion-card')
  const isActive = card?.classList.contains('active') ?? false

  document.querySelectorAll<HTMLElement>('.sem-expandable-panel').forEach((item) => {
    item.style.maxHeight = ''
  })
  document.querySelectorAll('.semester-accordion-card').forEach((item) => {
    item.classList.remove('active')
  })

  if (!isActive && card) {
    card.classList.add('active')
    panel.style.maxHeight = `${panel.scrollHeight + 30}px`
  }
}

function filterFaculty(value: string) {
  const filter = value.toLowerCase().trim()
  let visible = 0
  document.querySelectorAll<HTMLElement>('.faculty-card').forEach((card) => {
    const matches = card.textContent?.toLowerCase().includes(filter) ?? false
    card.style.display = matches ? '' : 'none'
    if (matches) visible += 1
  })
  const noResults = document.getElementById('facultyNoResults')
  if (noResults) noResults.style.display = visible === 0 ? 'block' : 'none'
}

function filterNotes(value: string) {
  const filter = value.toLowerCase().trim()
  const rows = document.querySelectorAll<HTMLElement>('.subject-row-entry')
  const cards = document.querySelectorAll<HTMLElement>('.semester-accordion-card')

  if (filter === '') {
    rows.forEach((row) => {
      row.style.display = ''
    })
    cards.forEach((card) => {
      card.style.display = ''
      const panel = card.querySelector<HTMLElement>('.sem-expandable-panel')
      if (panel && !card.classList.contains('active')) panel.style.maxHeight = ''
    })
    return
  }

  cards.forEach((card) => {
    let hasMatch = false
    const panel = card.querySelector<HTMLElement>('.sem-expandable-panel')
    card.querySelectorAll<HTMLElement>('.subject-row-entry').forEach((row) => {
      const matches = row.textContent?.toLowerCase().includes(filter) ?? false
      row.style.display = matches ? '' : 'none'
      if (matches) hasMatch = true
    })

    if (hasMatch) {
      card.style.display = ''
      card.classList.add('active')
      if (panel) panel.style.maxHeight = `${panel.scrollHeight + 50}px`
    } else {
      card.style.display = 'none'
      card.classList.remove('active')
      if (panel) panel.style.maxHeight = ''
    }
  })
}

function toggleSliderAudio(button: HTMLElement) {
  const container = button.closest('.video-slide-container') || button.parentElement
  const video = container?.querySelector('video')
  const icon = button.querySelector('i')
  if (!video || !icon) return

  if (video.muted || video.volume === 0) {
    video.muted = false
    video.volume = 1
    icon.className = 'fa-solid fa-volume-high'
    button.style.background = '#1d4ed8'
  } else {
    video.volume = 0
    video.muted = true
    icon.className = 'fa-solid fa-volume-xmark'
    button.style.background = 'rgba(15, 23, 42, 0.75)'
  }
}

function skipVideo(button: HTMLElement, seconds: number) {
  const container = button.closest('.video-slide-container')
  const video = container?.querySelector('video')
  if (!video || Number.isNaN(video.duration)) return
  let target = video.currentTime + seconds
  if (target < 0) target = 0
  if (target > video.duration) target = video.duration
  video.currentTime = target
}

function applyGalleryFilter(chip: HTMLElement) {
  document.querySelectorAll('.filter-chip').forEach((item) => item.classList.remove('active'))
  chip.classList.add('active')
  const filter = chip.getAttribute('data-filter')
  document.querySelectorAll<HTMLElement>('.drive-album-card').forEach((card) => {
    const category = card.getAttribute('data-category')
    card.style.display = filter === 'all' || category === filter ? '' : 'none'
  })
}
