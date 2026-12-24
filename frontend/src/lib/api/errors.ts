/** RFC 9457 problem details as returned by the PocNet API. */
export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  /** Present on ASP.NET Core validation problems. */
  errors?: Record<string, string[]>
}

export const NETWORK_ERROR_MESSAGE = 'Unable to reach the server. Check your connection.'

export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly detail: string | undefined
  readonly errors: Record<string, string[]> | undefined

  constructor(init: {
    status: number
    title: string
    detail?: string
    errors?: Record<string, string[]>
  }) {
    super(init.detail ?? init.title)
    this.name = 'ApiError'
    this.status = init.status
    this.title = init.title
    this.detail = init.detail
    this.errors = init.errors
  }

  static fromProblem(status: number, statusText: string, problem: ProblemDetails | null): ApiError {
    return new ApiError({
      status,
      title: nonEmpty(problem?.title) ?? nonEmpty(statusText) ?? `Request failed (${status})`,
      detail: nonEmpty(problem?.detail),
      errors: problem?.errors,
    })
  }

  static network(): ApiError {
    return new ApiError({ status: 0, title: NETWORK_ERROR_MESSAGE })
  }
}

function nonEmpty(value: string | undefined): string | undefined {
  return value?.trim() ? value : undefined
}

/** Best user-facing message for any error: problem detail, validation messages, then title. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.detail) return error.detail
    const validation = Object.values(error.errors ?? {}).flat()
    if (validation.length > 0) return validation.join(' ')
    return error.title
  }
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Please try again.'
}
