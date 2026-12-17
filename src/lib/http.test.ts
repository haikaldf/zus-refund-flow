import { http as mockHttp, HttpResponse, delay } from 'msw'
import { describe, expect, test } from 'vitest'
import { server } from '@/mocks/server'
import { describeError, http } from './http'

const failure = (path: string, timeout?: number) =>
  http.get(path, { timeout }).then(
    () => expect.fail('The request should have failed'),
    (error: unknown) => error,
  )

describe('failed requests become ApiErrors', () => {
  test('with the code and status the API sent', async () => {
    expect(await failure('/orders/nope')).toMatchObject({ code: 'ORDER_NOT_FOUND', status: 404 })
  })

  test('when the answer is not from the API, such as an HTML error page', async () => {
    server.use(mockHttp.get('*/page', () => HttpResponse.html('<h1>Oops</h1>', { status: 502 })))

    expect(await failure('/page')).toMatchObject({ code: 'UNEXPECTED', status: 502 })
  })

  test('when the request times out', async () => {
    server.use(mockHttp.get('*/slow', () => delay('infinite')))
    const error = await failure('/slow', 20)

    expect(error).toMatchObject({ code: 'TIMEOUT', status: null })
    expect(describeError(error)).toMatch(/took too long/)
  })

  test('when the server cannot be reached', async () => {
    server.use(mockHttp.get('*/offline', () => HttpResponse.error()))

    expect(await failure('/offline')).toMatchObject({ code: 'NETWORK', status: null })
  })
})
