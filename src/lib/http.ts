import axios, { AxiosError, isAxiosError } from 'axios'
import { z } from 'zod'

const errorBodySchema = z.object({ code: z.string(), message: z.string() })

/** Every failed request becomes one of these. `status` is null when no answer arrived. */
export class ApiError extends Error {
  readonly code: string
  readonly status: number | null

  constructor(code: string, status: number | null, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

export function toApiError(error: unknown): ApiError {
  if (!isAxiosError(error)) return new ApiError('UNEXPECTED', null, String(error))
  if (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT) {
    return new ApiError('TIMEOUT', null, error.message)
  }
  if (!error.response) return new ApiError('NETWORK', null, error.message)

  const body = errorBodySchema.safeParse(error.response.data)
  return new ApiError(
    body.success ? body.data.code : 'UNEXPECTED',
    error.response.status,
    body.success ? body.data.message : error.message,
  )
}

/** What to tell staff. Server messages are for developers and are not translated or reviewed. */
export function describeError(error: unknown): string {
  const code = error instanceof ApiError ? error.code : 'UNEXPECTED'
  if (code === 'TIMEOUT') return 'The server took too long to answer.'
  if (code === 'NETWORK') return 'The server can’t be reached. Check your internet connection.'
  return 'Something went wrong on the server.'
}

export const http = axios.create({
  baseURL: `${import.meta.env.BASE_URL}api`,
  timeout: 10_000,
})

http.interceptors.response.use(undefined, (error: unknown) => Promise.reject(toApiError(error)))
