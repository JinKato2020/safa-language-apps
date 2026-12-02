// Optional future pack images are stored independently from lesson/audio packs.
// Existing illustrations are bundled, so they also work before the first download.
import * as FileSystem from 'expo-file-system/legacy';
import { File } from 'expo-file-system';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex } from '@noble/hashes/utils';
import type { GuideImage, GuideImageResolver } from '@safa/shared';
import { CULTURE_IMAGES } from './cultureImages';

const pending = new Map<string, ReturnType<GuideImageResolver>>();
const verified = new Set<string>();
async function cachedImage(image: GuideImage) {
  if (!/^[a-f0-9]{64}$/.test(image.sha256)) return null;
  const bundled = CULTURE_IMAGES[image.sha256];
  if (bundled) return bundled;
  if (!/^https:\/\//.test(image.uri) || !FileSystem.documentDirectory) return null;
  const dir = `${FileSystem.documentDirectory}guide-images/`;
  const ext = /\.(jpg|jpeg|png|webp)$/i.exec(image.uri)?.[1]?.toLowerCase() ?? 'jpg';
  const uri = `${dir}${image.sha256}.${ext}`, temp = `${uri}.part`;
  const matches = async (path: string) => bytesToHex(sha256(await new File(path).bytes())) === image.sha256;
  const info = await FileSystem.getInfoAsync(uri);
  if (info.exists) {
    if (info.size > 0 && (verified.has(uri) || await matches(uri))) {
      verified.add(uri);
      return { uri };
    }
    verified.delete(uri);
    await FileSystem.deleteAsync(uri, { idempotent: true });
  }
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  try {
    const response = await FileSystem.downloadAsync(image.uri, temp);
    const downloaded = await FileSystem.getInfoAsync(temp);
    if (response.status !== 200 || !downloaded.exists || downloaded.size === 0 || !await matches(temp)) return null;
    await FileSystem.moveAsync({ from: temp, to: uri });
    verified.add(uri);
    return { uri };
  } finally {
    await FileSystem.deleteAsync(temp, { idempotent: true }).catch(() => {});
  }
}

export const resolveGuideImage: GuideImageResolver = image => {
  const key = image.sha256;
  const existing = pending.get(key);
  if (existing) return existing;
  const request = cachedImage(image).catch(() => null).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
};
