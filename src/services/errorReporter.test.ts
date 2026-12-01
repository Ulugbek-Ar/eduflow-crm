// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reportError, resetErrorReporter, setErrorSink } from './errorReporter'
import type { ErrorReport } from './errorReporter'

afterEach(() => resetErrorReporter())

describe('Xatolarni kuzatish', () => {
  it('xato serverga bir marta, tarmoq uzilishi — yuborilmaydi; manzildagi parametrlar olib tashlanadi', async () => {
    const sink = vi.fn(async (_report: ErrorReport) => undefined)
    setErrorSink(sink)
    window.history.replaceState(null, '', '/app?demo=1#finance')
    reportError(new TypeError('x is undefined'))
    reportError(new TypeError('x is undefined'))
    reportError(new TypeError('Failed to fetch'))
    expect(sink).toHaveBeenCalledTimes(1)
    expect(sink.mock.calls[0][0]).toMatchObject({ message: 'TypeError: x is undefined', url: 'http://localhost:3000/app' })
  })

  it('bitta sahifada ko\'pi bilan 10 ta; sink bo\'lmasa — hech narsa', () => {
    reportError(new Error('sinksiz'))
    const sink = vi.fn(async (_report: ErrorReport) => undefined)
    setErrorSink(sink)
    for (let i = 0; i < 15; i++) reportError(new Error(`xato ${i}`))
    expect(sink).toHaveBeenCalledTimes(10)
  })
})
