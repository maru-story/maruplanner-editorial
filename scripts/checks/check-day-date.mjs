import { pathToFileURL } from 'node:url';
import { sources } from './sources.mjs';
const days =
  'minggu senin selasa rabu kamis jumat sabtu sunday monday tuesday wednesday thursday friday saturday'.split(
    ' ',
  );
const months =
  'januari februari maret april mei juni juli agustus september oktober november desember january february march april may june july august september october november december'.split(
    ' ',
  );
const pattern = new RegExp(
  String.raw`\b(${days.join('|')}),\s+(\d{1,2})\s+(${months.join('|')})\s+(\d{4})\b`,
  'gi',
);
export function mismatches(source) {
  return [...source.matchAll(pattern)]
    .filter(([, day, d, m, y]) => {
      const date = new Date(Date.UTC(+y, months.indexOf(m.toLowerCase()) % 12, +d));
      return date.getUTCDate() !== +d || date.getUTCDay() !== days.indexOf(day.toLowerCase()) % 7;
    })
    .map((match) => match[0]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [path, source] of [...sources('apps'), ...sources('packages')]) {
    for (const bad of mismatches(source)) {
      console.error(path, bad);
      process.exitCode = 1;
    }
  }
}
