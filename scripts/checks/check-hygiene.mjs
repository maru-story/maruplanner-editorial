import { sources } from './sources.mjs';
const forbidden =
  /(?<![.\w])UNSPLASH_ACCESS_KEY['"]?\s*[:=]\s*['"]?[\w-]+|UNSPLASH_ACCESS_KEY\s*=\s*['"][\w-]+|NEXT_PUBLIC_UNSPLASH|Client-ID\s+[\w-]+|\bsk-[\w-]+|dall-e|midjourney|replicate\.delivery|fal\.media|oaidalleapiprodscus/i;
for (const [path, source] of sources('.')) {
  if (path === './scripts/checks/check-hygiene.mjs') continue;
  source.split('\n').forEach((line, i) => {
    if (
      forbidden.test(line) ||
      (/^\.\/apps\/(studio|editorial)\/src\//.test(path) &&
        line.includes('—') &&
        !/^\s*(\/\/|\*|\/\*)/.test(line))
    ) {
      console.error(path, i + 1, 'Check credentials, image source or UI punctuation');
      process.exitCode = 1;
    }
  });
}
