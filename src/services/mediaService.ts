import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { ApiClientError, SupportedImageMimeType } from '../types/api';
import { mockBackend } from './mockBackend';

export interface CapturedCompressedPhoto {
  uri: string;
  mimeType: SupportedImageMimeType;
  width: number;
  height: number;
  fileName: string;
}

export async function captureAndCompressPhoto(
  source: 'camera' | 'library'
): Promise<CapturedCompressedPhoto | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new ApiClientError(
        403,
        'FORBIDDEN',
        'Permiso de cámara denegado. Habilita el acceso en ajustes del dispositivo.'
      );
    }
  } else {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      throw new ApiClientError(
        403,
        'FORBIDDEN',
        'Permiso de galería denegado. Habilita el acceso a fotos para adjuntar evidencia.'
      );
    }
  }

  const pickerResult =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.9,
          allowsEditing: false,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.9,
          allowsEditing: false,
        });

  if (pickerResult.canceled || !pickerResult.assets?.length) {
    return null;
  }

  const asset = pickerResult.assets[0];
  let finalUri = asset.uri;
  let width = asset.width ?? 1280;
  let height = asset.height ?? 960;

  try {
    const context = ImageManipulator.manipulate(asset.uri);
    if (width > 1280) {
      context.resize({ width: 1280 });
    }
    const imageRef = await context.renderAsync();
    const saved = await imageRef.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.75,
    });
    finalUri = saved.uri;
    width = saved.width;
    height = saved.height;
  } catch {
    // Graceful fallback if platform/blob restricts image manipulation
    finalUri = asset.uri;
  }

  return {
    uri: finalUri,
    mimeType: 'image/jpeg',
    width,
    height,
    fileName: asset.fileName ?? `evidencia_${Date.now()}.jpg`,
  };
}

export async function uploadToPresignedUrl(
  uploadUrl: string,
  localUri: string,
  mimeType: SupportedImageMimeType
): Promise<void> {
  if (uploadUrl.startsWith('mock://')) {
    await mockBackend.uploadMockPresigned(uploadUrl, localUri);
    return;
  }

  let blob: Blob;
  try {
    const fileRes = await fetch(localUri);
    blob = await fileRes.blob();
  } catch {
    throw new ApiClientError(
      0,
      'VALIDATION_ERROR',
      'No se pudo leer el archivo de imagen local para subirlo.'
    );
  }

  // IMPORTANT (API_FRONTEND.md Sec. 6): Never attach Authorization header on presigned PUT
  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': mimeType,
    },
    body: blob,
  });

  if (!putRes.ok) {
    throw new ApiClientError(
      putRes.status,
      'NETWORK_ERROR',
      `Falló la subida directa de imagen al almacenamiento (HTTP ${putRes.status}).`
    );
  }
}
