import { blank, rounds, sorted, type Book, type Trade } from './model'

function espp(day: string, qty: number): Trade {
  return { id: `espp-${day}`, kind: 'espp', day, qty, bank: 'UBS' }
}

function purchases(first: string, last: string, qty: number): Trade[] {
  return rounds
    .filter((day) => day >= first && day <= last)
    .reverse()
    .map((day) => espp(day, qty))
}

// Whole shares at historical discounted prices and FX, saving 10% of NOK 500,000 in 2012
// with a NOK 30,000 annual raise. Fixed quantities keep sales and bank allocations reproducible.
const history = [
  [2013, 66, 71],
  [2014, 68, 59],
  [2015, 49, 37],
  [2016, 39, 38],
  [2017, 36, 32],
  [2018, 33, 30],
  [2019, 26, 24],
  [2020, 23, 21],
  [2021, 18, 15],
  [2022, 16, 16],
  [2023, 16, 14],
].flatMap(([year, spring, autumn]) => [espp(`${year}-05-01`, spring), espp(`${year}-11-01`, autumn)])

const employeeShares: Trade[] = [
  { id: 'rsu20', kind: 'rsu', day: '2020-03-02', qty: 8, bank: 'UBS', basis: 1773 },
  { id: 'veip20', kind: 'veip', day: '2020-04-01', qty: 12, bank: 'UBS', price: 154.68 },
  { id: 'rsu21', kind: 'rsu', day: '2021-03-01', qty: 8, bank: 'UBS', basis: 2219 },
  { id: 'veip21', kind: 'veip', day: '2021-04-06', qty: 10, bank: 'UBS', price: 281.63 },
  { id: 'bonus21', kind: 'rsu', day: '2021-09-01', qty: 2, bank: 'UBS', basis: 2935, note: 'VEIP-bonus' },
  { id: 'rsu22', kind: 'rsu', day: '2022-03-01', qty: 8, bank: 'UBS', basis: 2750 },
  { id: 'veip22', kind: 'veip', day: '2022-04-01', qty: 10, bank: 'UBS', price: 340.64 },
  { id: 'bonus22', kind: 'rsu', day: '2022-09-01', qty: 2, bank: 'UBS', basis: 2890, note: 'VEIP-bonus' },
  { id: 'rsu23', kind: 'rsu', day: '2023-03-01', qty: 8, bank: 'UBS', basis: 2723 },
  { id: 'veip23', kind: 'veip', day: '2023-04-03', qty: 10, bank: 'UBS', price: 285.84 },
  { id: 'bonus23', kind: 'rsu', day: '2023-09-01', qty: 2, bank: 'UBS', basis: 3471, note: 'VEIP-bonus' },
  { id: 'rsu24', kind: 'rsu', day: '2024-03-01', qty: 8, bank: 'UBS', basis: 4032 },
  { id: 'veip24', kind: 'veip', day: '2024-04-02', qty: 10, bank: 'UBS', price: 336.46 },
  { id: 'bonus24', kind: 'rsu', day: '2024-09-03', qty: 2, bank: 'UBS', basis: 3645, note: 'VEIP-bonus' },
  { id: 'k5', kind: 'rsu', day: '2025-03-03', qty: 8, bank: 'UBS', basis: 3850 },
  { id: 'k6', kind: 'veip', day: '2025-04-01', qty: 10, bank: 'UBS', price: 312, basis: 3290 },
  { id: 'bonus25', kind: 'rsu', day: '2025-09-02', qty: 2, bank: 'UBS', basis: 2568, note: 'VEIP-bonus' },
  { id: 'rsu26', kind: 'rsu', day: '2026-03-02', qty: 8, bank: 'UBS', basis: 1970 },
  { id: 'veip26', kind: 'veip', day: '2026-04-01', qty: 10, bank: 'UBS', price: 197.06 },
  { id: 'bonus26', kind: 'rsu', day: '2026-09-01', qty: 2, bank: 'UBS', basis: 1756, note: 'VEIP-bonus' },
]

// Public, synthetic portfolios. Both go through the same validator as a user's file.
export const simpleExample: Book = {
  ...blank(),
  trades: [
    ...purchases('2022-05-01', '2024-05-01', 15),
    { id: 's1', kind: 'sale', day: '2024-09-10', qty: 20, bank: 'UBS', price: 345, fee: 5, fx: 10.5 },
    ...purchases('2024-11-01', '2026-11-01', 15),
  ],
  certificates: [{ bank: 'UBS', from: '2024-01-01' }],
}
export const fullExample: Book = {
  ...blank(),
  trades: sorted([
    { id: 'k1', kind: 'espp', day: '2012-05-01', qty: 78, bank: 'UBS' },
    { id: 'k2', kind: 'espp', day: '2012-11-01', qty: 75, bank: 'UBS' },
    { id: 'k3', kind: 'buy', day: '2012-11-01', qty: 6, bank: 'UBS', price: 68, fx: 5.7, fee: 2 },
    ...history,
    ...employeeShares,
    { id: 's1', kind: 'sale', day: '2024-02-20', qty: 78, bank: 'UBS', price: 370, fee: 5, fx: 10.5 },
    espp('2024-05-01', 16),
    {
      id: 's2',
      kind: 'sale',
      day: '2024-09-10',
      qty: 4,
      bank: 'UBS',
      price: 345,
      picks: [
        { id: 'k2', qty: 3 },
        { id: 'k3', qty: 1 },
      ],
    },
    { id: 'm1', kind: 'move', day: '2025-01-22', qty: 4, bank: 'UBS', to: 'DNB' },
    {
      id: 'k4',
      kind: 'reinvest',
      day: '2025-02-18',
      qty: 1,
      bank: 'UBS',
      price: 380,
      note: 'Utbytte og egne midler',
    },
    { id: 'k8', kind: 'buy', day: '2025-03-20', qty: 2, bank: 'DNB', price: 310, fx: 10.8 },
    { id: 's3', kind: 'sale', day: '2025-03-25', qty: 75, bank: 'UBS', price: 310, fee: 5 },
    { id: 'k7', kind: 'espp', day: '2025-05-01', qty: 17, bank: 'UBS' },
    { id: 's4', kind: 'sale', day: '2025-06-05', qty: 5, bank: 'DNB', price: 317, fee: 3, fx: 10.6 },
    { id: 's5', kind: 'sale', day: '2025-08-20', qty: 80, bank: 'UBS', price: 255, fee: 5 },
    { id: 's6', kind: 'sale', day: '2025-10-20', qty: 90, bank: 'UBS', price: 245, fee: 5 },
    ...purchases('2025-11-01', '2026-05-01', 20),
    { id: 's7', kind: 'sale', day: '2026-10-20', qty: 33, bank: 'UBS', price: 250, fee: 5 },
    espp('2026-11-01', 16),
  ]),
  certificates: [{ bank: 'UBS', from: '2024-04-01', until: '2028-12-31' }],
  skipped: ['2024-11-01'],
  dividendBanks: {
    '2025-02-14': [
      { bank: 'UBS', qty: 936 },
      { bank: 'DNB', qty: 4 },
    ],
  },
}
export const examples = {
  simple: { portfolio: simpleExample, text: JSON.stringify(simpleExample, null, 2) },
  full: { portfolio: fullExample, text: JSON.stringify(fullExample, null, 2) },
}
export type ExampleMode = keyof typeof examples
