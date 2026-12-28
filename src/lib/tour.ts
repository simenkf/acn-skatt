import { driver } from 'driver.js'
import { nextTick } from 'vue'
import { touring, page, type Page } from '../state'
import { tr } from './i18n'

const key = 'acn-tour-seen'
let seen = false

export function offerTour() {
  if (seen) return
  try {
    if (localStorage.getItem(key)) return
  } catch (error) {
    console.warn(error)
  }
  startTour()
}

export function startTour() {
  if (touring.value) return
  const origin = page.value
  const originHash = location.hash
  const compact = matchMedia('(max-height: 620px)')
  const mobile = matchMedia('(max-width: 960px)')
  const step = (view: Page, target: string | (() => string), title: string, description: string) => ({
    view,
    get element() {
      return typeof target === 'string' ? target : target()
    },
    popover: { title: tr(title), description: tr(description) },
  })
  const steps = [
    step(
      'home',
      '[data-tour="save"]',
      'Din portefølje, din fil',
      'Omvisningen bruker eksempeltall. I din egen portefølje velger du «Lagre fil» for å lagre kjøp og salg i en JSON-fil. Ta vare på den nyeste filen og åpne den igjen neste gang.',
    ),
    step(
      'trades',
      () => (compact.matches ? '.trade-actions button' : '.trade-actions'),
      'Transaksjoner',
      'Ta med alle kjøp og salg, også fra tidligere år. For vanlige ESPP-kjøp trenger du bare dato og antall aksjer. Har du importert kjøp, må du legge til salg selv.',
    ),
    step(
      'home',
      () => (compact.matches ? '.heroStats > div' : '.heroStats'),
      'Oversikt',
      'Når du registrerer en handel, oppdateres beregningene automatisk. Du trenger ikke slå opp valutakurser, summere utbytte eller regne ut skjerming selv.',
    ),
    step(
      'home',
      () => (compact.matches ? '.callout .primary' : '.callout'),
      'Skattemelding',
      'Her ser du nøkkeltallene for det valgte inntektsåret. Klikk på «Se skattemelding» for å se feltene du skal fylle ut eller velge et annet inntektsår.',
    ),
    step(
      'home',
      () => (mobile.matches ? 'header .mobile' : 'nav'),
      'Innsikt og verktøy',
      '«Innsikt» og «Verktøy» er valgfrie. Her kan du se beregningene eller simulere et salg. Du kan alltid starte omvisningen på nytt fra «Brukerveiledning».',
    ),
  ]

  // Preview pages without adding tour steps to browser history.
  async function show(index: number, initial = false) {
    const step = steps[index]
    page.value = step.view
    await nextTick()
    window.scrollTo(0, 0)
    if (initial) tour.drive()
    else if (tour.isActive()) tour.moveTo(index)
  }

  function leavePreview() {
    if (location.hash !== originHash) tour.destroy()
  }

  function updateLayout() {
    const index = tour.getActiveIndex()
    if (index !== undefined) void show(index)
  }

  const tour = driver({
    steps,
    animate: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    disableActiveInteraction: true,
    overlayColor: '#16132e',
    overlayOpacity: 0.62,
    stageRadius: 12,
    stagePadding: 6,
    popoverClass: 'acn-tour',
    showProgress: true,
    progressText: '{{current}} / {{total}}',
    nextBtnText: tr('Neste'),
    prevBtnText: tr('Forrige'),
    doneBtnText: tr('Ferdig'),
    closeBtnLabel: tr('Avslutt omvisning'),
    onPopoverRender({ closeButton }) {
      closeButton.textContent = tr('Avslutt omvisning')
    },
    onHighlighted(element) {
      if (!element || (!compact.matches && !element.matches('.callout'))) return
      requestAnimationFrame(() => {
        if (tour.getActiveElement() !== element) return
        element.scrollIntoView({ block: 'start' })
        tour.refresh()
      })
    },
    onNextClick() {
      if (tour.isLastStep()) tour.destroy()
      else void show(tour.getActiveIndex()! + 1)
    },
    onPrevClick() {
      if (tour.hasPreviousStep()) void show(tour.getActiveIndex()! - 1)
    },
    onDestroyed() {
      window.removeEventListener('hashchange', leavePreview)
      compact.removeEventListener('change', updateLayout)
      mobile.removeEventListener('change', updateLayout)
      touring.value = false
      if (location.hash === originHash) page.value = origin
      window.scrollTo(0, 0)
      seen = true
      try {
        localStorage.setItem(key, '1')
      } catch (error) {
        console.warn(error)
      }
    },
  })
  touring.value = true
  window.addEventListener('hashchange', leavePreview)
  compact.addEventListener('change', updateLayout)
  mobile.addEventListener('change', updateLayout)
  void show(0, true)
}
