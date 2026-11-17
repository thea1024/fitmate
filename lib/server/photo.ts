import {isPhotoType, matchesImage, maxPhotoBytes} from '../food-photo';

export function validPhotoDataUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > Math.ceil(maxPhotoBytes / 3) * 4 + 32) return false;
  const match = /^data:([^;,]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || !isPhotoType(match[1]) || match[2].length % 4 !== 0) return false;
  const bytes = Buffer.from(match[2], 'base64');
  return bytes.length <= maxPhotoBytes && matchesImage(bytes, match[1]);
}
