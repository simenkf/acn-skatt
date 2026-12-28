import { appliedShield, type Report } from './engine'
import { tr } from './i18n'
import { D, nowYear } from './model'

function dividendUsd(r: Report) {
  if (r.net?.isZero()) return D(0)
  if (!r.net || !r.gross?.gt(0)) return null
  // Apply the taxable share of gross dividends to the actual USD payouts.
  return r.payouts
    .reduce((sum, p) => sum.plus(p.dollars), D(0))
    .mul(r.net)
    .div(r.gross)
}

type Field = {
  name: string
  short?: string
  value: Report['value'] | number
  description: string
  dollars?: boolean
  estimate?: boolean
  shield?: boolean
}

export function reportFields(r: Report, usd = false): Field[] {
  const estimate = usd && !!r.net?.gt(0) && !!r.used?.gt(0)
  const fields: Field[] = [
    {
      name: tr('Antall aksjer per 31. desember i inntektsåret'),
      short: r.y === nowYear ? tr('Aksjer hittil i år') : tr('Aksjer ved årsslutt'),
      value: r.n,
      description: tr('Tell alle ordinære depoter. Har du solgt alt, fører du 0.'),
    },
    {
      name: tr('Formue'),
      short: tr('Formuesverdi ved årsslutt'),
      value: !usd ? r.value : !r.n ? D(0) : r.close ? D(r.close).mul(r.n) : null,
      dollars: usd,
      description: tr('Markedsverdi før eventuell verdsettingsrabatt'),
    },
    {
      name: tr('Skattepliktig utbytte'),
      value: usd ? dividendUsd(r) : r.net,
      dollars: usd,
      estimate,
      description: estimate
        ? tr('USD-beløpet er et anslag ved delvis skjerming. Velg NOK for det beregnede beløpet.')
        : tr('Brutto utbytte minus skjerming, før kildeskatt. Før 0 hvis skjermingen dekker alt.'),
    },
  ]
  if (r.lines.some((l) => l.sale)) {
    fields.push(
      {
        name: tr('Skattepliktig gevinst'),
        value: r.gain,
        description: tr('Gevinst etter skjerming. Før summen av gevinstene, ikke salgssummen.'),
      },
      {
        name: tr('Fradragsberettiget tap'),
        value: r.loss,
        description: tr('Før summen av tapene uten minustegn. Ikke trekk tap fra gevinst selv.'),
      },
    )
  }
  fields.push({
    name: tr('Anvendt skjerming'),
    value: appliedShield(r),
    shield: true,
    description: tr(
      'Brukt på utbytte og gevinst til sammen. Beløpet er allerede trukket fra. Ikke ta med ubrukt skjerming.',
    ),
  })
  return fields
}
