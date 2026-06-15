/**
 * Recorder behind the msw#943 workaround: `onUnhandledRequest: 'error'` alone
 * does not fail a vitest test, so setup.node.ts records every miss here and
 * asserts the list is empty after each test.
 */
const misses: Array<string> = []

export const recordUnhandledRequest = (description: string): void => {
  misses.push(description)
}

export const readUnhandledRequests = (): ReadonlyArray<string> => [...misses]

export const clearUnhandledRequests = (): void => {
  misses.length = 0
}
