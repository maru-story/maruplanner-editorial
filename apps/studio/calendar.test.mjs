import { it, expect } from 'vitest';
import { mismatches } from '../../scripts/checks/check-day-date.mjs';
it('ERR-002 rejects wrong weekdays and impossible dates', () => {
  const wrong = ['Minggu', '14 November 2026'].join(', ');
  expect(mismatches(wrong)).toEqual([wrong]);
  expect(mismatches(['Sunday', '31 February 2026'].join(', '))).toHaveLength(1);
  expect(mismatches('Sabtu, 14 November 2026 and Sunday, 20 December 2026')).toEqual([]);
});
