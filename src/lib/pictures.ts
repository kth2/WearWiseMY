/** Pictures the user adds (wardrobe photos and "我的灵感"): checked and made smaller before they are kept on the phone. */

export const MAX_SIDE = 1200;
export const MAX_BYTES = 8 * 1024 * 1024;

/**
 * Makes a big phone picture smaller (max 1200px, JPEG) so it stores and sends quickly.
 * Null when this browser cannot show the picture at all (some phones save HEIC).
 */
export async function shrinkImage(file: Blob): Promise<Blob | null> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    return null;
  }
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 600_000 && file.type.startsWith('image/')) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.82));
    return out ?? file;
  } catch {
    return file;
  } finally {
    bmp.close();
  }
}

/** Some phones hand over a picture without saying what it is, so only a type that is surely something else is refused. */
export const maybeImage = (file: Blob): boolean => !file.type || file.type === 'application/octet-stream' || file.type.startsWith('image/');

export type PictureError = 'notImage' | 'unreadable' | 'tooBig';

/** The picture as it will be stored, or why it can't be. */
export async function readPicture(file: Blob): Promise<{ blob: Blob } | { error: PictureError }> {
  if (!maybeImage(file)) return { error: 'notImage' };
  const small = await shrinkImage(file);
  if (!small) return { error: 'unreadable' };
  if (small.size > MAX_BYTES) return { error: 'tooBig' };
  if (small !== file || typeof file.arrayBuffer !== 'function') return { blob: small };
  try {
    // A copy of the bytes, not a pointer to a file that the phone may move or delete.
    return { blob: new Blob([await file.arrayBuffer()], { type: file.type }) };
  } catch {
    return { error: 'unreadable' };
  }
}
