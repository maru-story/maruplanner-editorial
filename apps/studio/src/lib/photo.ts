export function dimensions(width: number, height: number) {
  const scale = Math.min(1, 1200 / Math.max(width, height));
  return [width, height].map((n) => Math.max(1, Math.round(n * scale))) as [number, number];
}
export function checkSize(bytes: number) {
  if (!Number.isInteger(bytes) || bytes < 1 || bytes > 2097152) throw new Error('size');
}
export async function compress(file: File, signal: AbortSignal) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('format');
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  try {
    signal.throwIfAborted();
    [canvas.width, canvas.height] = dimensions(image.width, image.height);
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  } finally {
    image.close();
  }
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', 0.84),
  );
  signal.throwIfAborted();
  if (blob?.type !== 'image/webp') throw new Error('format');
  checkSize(blob.size);
  return blob;
}

// Project a small RGB sample onto its first principal axis, then average quintiles.
export async function localColors(url: string, signal: AbortSignal) {
  const image = new Image();
  image.src = url;
  await image.decode();
  signal.throwIfAborted();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 50;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0, 50, 50);
  const pixels = ctx.getImageData(0, 0, 50, 50).data;
  const rows = Array.from({ length: 2500 }, (_, i) => Array.from(pixels.slice(i * 4, i * 4 + 3)));
  const mean = (group: number[][]) =>
    [0, 1, 2].map((i) => group.reduce((n, row) => n + row[i]!, 0) / group.length);
  const center = mean(rows);
  const centered = rows.map((row) => row.map((x, i) => x - center[i]!));
  let axis = [1, 1, 1];
  const dot = (row: number[]) => row.reduce((n, x, i) => n + x * axis[i]!, 0);
  for (let i = 0; i < 12; i++) {
    const next = mean(centered.map((row) => row.map((x) => x * dot(row))));
    const length = Math.hypot(...next) || 1;
    axis = next.map((x) => x / length);
  }
  rows.sort((a, b) => dot(a) - dot(b));
  return [0, 500, 1000, 1500, 2000].map(
    (i) =>
      '#' +
      mean(rows.slice(i, i + 500))
        .map((x) => Math.round(x).toString(16).padStart(2, '0'))
        .join(''),
  );
}
