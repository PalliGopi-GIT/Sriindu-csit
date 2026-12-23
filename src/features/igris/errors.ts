/** A request that failed validation or policy before reaching the provider. */
export class IgrisRequestError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message)
    this.name = 'IgrisRequestError'
  }
}

export type IgrisProviderErrorKind =
  'timeout' | 'rate_limited' | 'unauthorized' | 'invalid_response' | 'network' | 'upstream'

export class IgrisProviderError extends Error {
  constructor(
    public readonly kind: IgrisProviderErrorKind,
    message: string,
    public readonly upstreamStatus?: number,
  ) {
    super(message)
    this.name = 'IgrisProviderError'
  }
}
