// eslint-disable-next-line unicorn/consistent-boolean-name
export function toBoolean(value: unknown): boolean {
  return (['1', 1, true] as unknown[]).includes(value)
}
