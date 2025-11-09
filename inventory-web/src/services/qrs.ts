import QRCode from 'qrcode';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../lib/firebaseClient';

export const generateQrDataUrl = async (text: string) => {
  return QRCode.toDataURL(text, { type: 'image/png' });
};

export const uploadQrToStorage = async (pcId: string, dataUrl: string) => {
  // convert dataURL to blob
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const path = `qrs/${pcId}.png`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, blob, { contentType: 'image/png' });
  const url = await getDownloadURL(storageRef);
  return { path, url };
};

export default { generateQrDataUrl, uploadQrToStorage };
