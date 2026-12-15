import { Platform } from 'react-native';
import {
  pick,
  keepLocalCopy,
  isErrorWithCode,
  errorCodes,
} from '@react-native-documents/picker';
import { validateMedia, type LocalMedia } from './model';

let pickerActive = false;

export async function pickLibraryMedia(): Promise<LocalMedia | null> {
  if (pickerActive) return null;
  pickerActive = true;
  try {
    const [file] = await pick({
      allowMultiSelection: false,
      mode: 'import',
      type:
        Platform.OS === 'ios'
          ? ['public.image', 'public.movie', 'public.audio']
          : ['image/*', 'video/*', 'audio/*'],
    });
    const name = file.name ?? 'media-file';
    const size = file.size ?? 0;
    if (size > 50 * 1024 * 1024) {
      throw new Error('File must be 50 MB or smaller.');
    }
    const [copy] = await keepLocalCopy({
      destination: 'cachesDirectory',
      files: [
        {
          uri: file.uri,
          fileName: `${Date.now()}-${name.replace(/[^A-Za-z0-9._-]/g, '_')}`,
        },
      ],
    });
    if (copy.status !== 'success') {
      throw new Error(
        'This file could not be opened. Please try another file.',
      );
    }
    const mime =
      file.type ||
      (/\.(mp3|wav|m4a|aac|ogg)$/i.test(name)
        ? 'audio/mpeg'
        : /\.(mp4|mov|webm)$/i.test(name)
        ? 'video/mp4'
        : 'image/jpeg');
    return { uri: copy.localUri, name, size, type: mime };
  } catch (error) {
    if (
      isErrorWithCode(error) &&
      (error.code === errorCodes.OPERATION_CANCELED ||
        error.code === errorCodes.IN_PROGRESS)
    ) {
      return null;
    }
    throw error;
  } finally {
    pickerActive = false;
  }
}

export async function pickSetupImage(): Promise<LocalMedia | null> {
  if (pickerActive) return null;
  pickerActive = true;
  try {
    const [file] = await pick({
      allowMultiSelection: false,
      mode: 'import',
      type:
        Platform.OS === 'ios'
          ? [
              'public.png',
              'public.jpeg',
              'com.compuserve.gif',
              'public.svg-image',
            ]
          : ['image/png', 'image/jpeg', 'image/gif', 'image/svg+xml'],
    });
    const name = file.name ?? '';
    validateMedia({ name, size: file.size, type: file.type });
    const [copy] = await keepLocalCopy({
      destination: 'cachesDirectory',
      files: [
        {
          uri: file.uri,
          fileName: `${Date.now()}-${name.replace(/[^A-Za-z0-9._-]/g, '_')}`,
        },
      ],
    });
    if (copy.status !== 'success') {
      throw new Error(
        'This image could not be opened. Please try another file.',
      );
    }
    return { uri: copy.localUri, name, size: file.size!, type: file.type! };
  } catch (error) {
    if (
      isErrorWithCode(error) &&
      (error.code === errorCodes.OPERATION_CANCELED ||
        error.code === errorCodes.IN_PROGRESS)
    ) {
      return null;
    }
    throw error;
  } finally {
    pickerActive = false;
  }
}
