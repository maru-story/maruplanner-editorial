import { readdirSync, readFileSync } from 'node:fs';
export function* sources(dir) {
  for (const file of readdirSync(dir, { withFileTypes: true })) {
    const path = dir + '/' + file.name;
    if (file.isDirectory()) {
      if (
        !['.next', '.turbo', 'node_modules', 'dist', 'build', 'out', 'coverage', '.git'].includes(
          file.name,
        )
      )
        yield* sources(path);
    } else if (
      /\.(?:[cm]?[jt]sx?|json|css|html|mdx?|ya?ml)$/.test(path) ||
      file.name === '.env.example'
    )
      yield [path, readFileSync(path, 'utf8')];
  }
}
