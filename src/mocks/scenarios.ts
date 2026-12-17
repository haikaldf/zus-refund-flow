/**
 * Demo scenarios, chosen with `?mock=<name>` in the page URL. Each failure clears after the number
 * of requests below, so pressing Retry shows the recovery. Queries retry once by themselves before
 * showing an error, which is why loading the order has to fail twice.
 */
const FAILURES = {
  'fail-order': 2,
  'fail-quote': 1,
  'fail-submit': 1,
  timeout: 1,
  conflict: 1,
}

export type Failure = keyof typeof FAILURES
export type Scenario = Failure | 'slow' | 'reset'

let active: string | null = null
let failuresLeft = 0

export function setScenario(scenario: string | null) {
  active = scenario
  failuresLeft = scenario && scenario in FAILURES ? FAILURES[scenario as Failure] : 0
}

export const isScenario = (scenario: Scenario) => active === scenario

/** True when this request should fail. Each call uses up one failure. */
export function takeFailure(failure: Failure): boolean {
  if (active !== failure || failuresLeft === 0) return false
  failuresLeft -= 1
  return true
}
