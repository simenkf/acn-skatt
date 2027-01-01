import { vi } from 'vitest'

vi.useFakeTimers({ toFake: ['Date'] })
vi.setSystemTime(new Date('2026-12-26T12:00:00Z'))
