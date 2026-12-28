import { it, expect } from 'vitest';
import { mismatches } from '../../scripts/checks/check-day-date.mjs';
it('ERR-002 rejects wrong weekdays and impossible dates', () => {
  const wrong = ['Minggu', '14 November 2026'].join(', ');
  expect(mismatches(wrong)).toEqual([wrong]);
  expect(mismatches(['Sunday', '31 February 2026'].join(', '))).toHaveLength(1);
  expect(mismatches('Sabtu, 14 November 2026 and Sunday, 20 December 2026')).toEqual([]);
});
it('ERR-002 checks optional commas, Friday spellings and English month-first dates', () => {
  for (const [wrong, valid] of [
    ["Jum'at, ", 'Sabtu, '],
    ['Jumat, ', 'Sabtu, '],
    ['Minggu ', 'Sabtu '],
    ['Sunday, ', 'Saturday, '],
  ]) {
    const date = wrong.startsWith('Sunday') ? 'November 14, 2026' : '14 November 2026';
    expect.soft(mismatches(wrong + date)).toEqual([wrong + date]);
    expect.soft(mismatches(valid + date)).toEqual([]);
  }
  expect(mismatches("Jum'at, 13 November 2026 dan Jumat, 13 November 2026")).toEqual([]);
});
