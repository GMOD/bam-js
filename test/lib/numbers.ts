function isNumericArray(value: unknown): value is ArrayLike<number> {
  return (
    Array.isArray(value) ||
    (ArrayBuffer.isView(value) && !(value instanceof DataView))
  )
}

/** A B-array tag's values as plain numbers, whichever array type decoded them. */
export function numbers(value: unknown) {
  if (!isNumericArray(value)) {
    throw new Error(`not a numeric array: ${String(value)}`)
  }
  return Array.from(value)
}
