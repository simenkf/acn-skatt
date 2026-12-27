import { blank, type Book } from './model'

// Public, synthetic portfolios. Both go through the same validator as a user's file.
export const simpleExample: Book = {
  ...blank(),
  trades: [
    { id: 'k1', kind: 'espp', day: '2024-05-01', qty: 8, bank: 'UBS' },
    { id: 'k2', kind: 'espp', day: '2024-11-01', qty: 4, bank: 'UBS' },
  ],
}
export const fullExample: Book = {
  ...blank(),
  trades: [
    { id: 'k1', kind: 'espp', day: '2023-11-01', qty: 4, bank: 'UBS' },
    { id: 's1', kind: 'sale', day: '2024-02-20', qty: 4, bank: 'UBS', price: 370, fee: 5, fx: 10.5 },
    { id: 'k2', kind: 'espp', day: '2024-05-01', qty: 8, bank: 'UBS' },
    { id: 'k3', kind: 'buy', day: '2024-05-01', qty: 6, bank: 'UBS', price: 302, fx: 10.95, fee: 2 },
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
    { id: 'k5', kind: 'rsu', day: '2025-03-03', qty: 3, bank: 'UBS', basis: 3850 },
    { id: 'k6', kind: 'veip', day: '2025-04-01', qty: 2, bank: 'UBS', price: 312, basis: 3290 },
    { id: 'k7', kind: 'espp', day: '2025-05-01', qty: 5, bank: 'UBS' },
  ],
  certificates: [{ bank: 'UBS', from: '2024-04-01', until: '2028-12-31' }],
  skipped: ['2024-11-01'],
  dividendBanks: {
    '2025-02-14': [
      { bank: 'UBS', qty: 6 },
      { bank: 'DNB', qty: 4 },
    ],
  },
}
export const examples = {
  simple: { portfolio: simpleExample, text: JSON.stringify(simpleExample, null, 2) },
  full: { portfolio: fullExample, text: JSON.stringify(fullExample, null, 2) },
}
export type ExampleMode = keyof typeof examples
