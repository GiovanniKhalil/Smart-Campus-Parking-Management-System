/**
 * Automated Acceptance & Unit Test Suite Entry (Step 4)
 *
 * Run all tests via: `npm test` (executes `vitest run` against `src/tests/scpms.test.ts`).
 */
export const TEST_SUITE_INFO = {
  framework: 'Vitest',
  suiteFile: 'src/tests/scpms.test.ts',
  coveredAcceptanceTests: [
    'AT-05',
    'AT-09',
    'AT-10',
    'AT-12',
    'AT-13',
    'AT-14',
    'AT-15',
    'AT-16',
    'AT-18',
    'AT-19',
    'AT-21',
    'AT-22',
    'AT-25',
    'AT-26',
    'AT-27',
  ],
} as const;
