import type { ZodIssue } from 'zod'

export class ExtractionSchemaError extends Error {
  readonly issues: ZodIssue[]

  constructor(issues: ZodIssue[]) {
    super(`Gemini response failed schema validation (${issues.length} issue(s))`)
    this.name = 'ExtractionSchemaError'
    this.issues = issues
  }
}

export class NotABillError extends Error {
  readonly reason: string

  constructor(reason: string) {
    super(`Input is not a utility bill: ${reason}`)
    this.name = 'NotABillError'
    this.reason = reason
  }
}

export class ModelCallError extends Error {
  readonly cause?: unknown

  constructor(message: string, cause?: unknown) {
    super(message)
    this.name = 'ModelCallError'
    this.cause = cause
  }
}
