// Prise de vue, compression et stockage des photos de constats
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Directory, File, Paths } from 'expo-file-system';

const MAX_SIDE = 1280;

function photosDir() {
  const dir = new Directory(Paths.document, 'photos');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

async function compressAndStore(uri: string, width: number, height: number): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_SIDE) {
    ctx.resize(width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await ctx.renderAsync();
  const result = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
  const dest = new File(photosDir(), `${Date.now()}-${Math.random().toString(16).slice(2, 8)}.jpg`);
  await new File(result.uri).move(dest);
  return dest.uri;
}

/** Ouvre l'appareil photo (ou la galerie) et renvoie les URIs locales des photos compressées. */
export async function capturePhotos(source: 'camera' | 'library', max: number): Promise<string[]> {
  const perm = source === 'camera'
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error(source === 'camera' ? "Accès à l'appareil photo refusé" : 'Accès à la galerie refusé');
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: source === 'library', selectionLimit: max };
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (res.canceled) return [];
  const out: string[] = [];
  for (const a of res.assets.slice(0, max)) out.push(await compressAndStore(a.uri, a.width, a.height));
  return out;
}

export async function photoToDataUrl(uri: string): Promise<string> {
  return `data:image/jpeg;base64,${await new File(uri).base64()}`;
}

export function deletePhoto(uri: string) {
  try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* fichier déjà absent */ }
}
