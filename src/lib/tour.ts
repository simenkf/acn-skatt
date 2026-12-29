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
      'Her ser du tallene du skal føre for det valgte inntektsåret. Velg «Se skattemelding» for å se hvor og hvordan du fører tallene, sjekke beregningene eller bytte inntektsår.',
    ),
    step(
      'report',
      '#page-actions',
      'Inntektsår og PDF',
      'Her velger du hvilket inntektsår du vil se. Bruk skriverikonet for å velge en kort eller detaljert rapport. I utskriftsvinduet kan du lagre rapporten som PDF.',
    ),
    step(
      'home',
      () => (mobile.matches ? 'header .mobile' : 'nav'),
      'Innsikt og verktøy',
      'Nå har du sett det du trenger for å fylle ut skattemeldingen. Resten er valgfritt. Bli med videre for å se avkastningen din, utforske «Innsikt» og prøve et salg.',
    ),
    step(
      'home',
      () => (compact.matches ? '.returns h2' : '.return-values'),
      'Anslått avkastning',
      'Nederst på «Oversikt» ser du hva ESPP-rabatten har betydd for avkastningen din, og et anslag på hva du sitter igjen med etter skatt hvis du selger alt nå.',
    ),
    step(
      'div',
      () => (compact.matches ? '.sumdiv strong' : '.sumdiv'),
      'Utbytte',
      'Her ser du samlet utbytte før skjerming og kildeskatt. Lenger ned kan du velge år og kontrollere hver utbetaling mot kontoutskriften din.',
    ),
    step(
      'shield',
      () => (compact.matches ? '.report-sums h2' : '.report-sums .card'),
      'Skjerming',
      'Skjerming kan redusere skattepliktig utbytte og gevinst. Her ser du hvor mye du har brukt i året du har valgt, og hva du tar med deg til neste år.',
    ),
    step(
      'tax',
      () => (compact.matches ? '.taxcards h3' : '.taxcards'),
      'Kildeskatt',
      'Her ser du hvor mye irsk skatt som kan ha blitt trukket fra utbyttet ditt, og hvor mye du kan ha spart med et gyldig V2A-skjema.',
    ),
    step(
      'simulate',
      '[data-tour="simulate"]',
      'Simuler salg',
      'Prøv ulike salgsdatoer, antall aksjer og kurser for å se hvordan det påvirker gevinst og skatt. Simuleringen endrer ikke porteføljen din.',
    ),
    step(
      'help',
      () => (compact.matches ? '.guide-card a' : '.guide-card'),
      'Brukerveiledning',
      'På guide.acnskatt.app finner du den årlige presentasjonen min om Accenture-aksjer, V2A og skattemeldingen. Her kan du også be om en kalenderinvitasjon.',
    ),
    step(
      'help',
      '[data-tour="restart"]',
      'Start omvisning på nytt',
      'Vil du ta en ny runde senere? Velg «Start omvisning» øverst i «Brukerveiledning». Du får se de samme eksempeltallene uten at porteføljen din endres.',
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
      if (
        !element ||
        (!compact.matches &&
          !element.matches(
            '.callout, .return-values, .report-sums .card, .guide-card, [data-tour="simulate"]',
          ))
      )
        return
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
