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
const weekday = days.join('|').replace('jumat', "jum['’]?at");
const month = months.join('|');
const pattern = new RegExp(
  String.raw`\b(${weekday}),?\s+(?:(\d{1,2})\s+(${month})|(${month})\s+(\d{1,2}),?)\s+(\d{4})\b`,
  'gi',
);
export function mismatches(source) {
  return [...source.matchAll(pattern)]
    .filter(([, day, d, m, firstMonth, secondDay, y]) => {
      const number = Number(d ?? secondDay);
      const monthIndex = months.indexOf((m ?? firstMonth).toLowerCase()) % 12;
      const date = new Date(Date.UTC(+y, monthIndex, number));
      const expected = days.indexOf(day.toLowerCase().replace(/['’]/, '')) % 7;
      return date.getUTCDate() !== number || date.getUTCDay() !== expected;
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
