import { BrowserQRCodeReader } from '@zxing/browser';
import { parseQrPayload } from './parser';
import { ensureUserProfile } from '../services/users';
import { db } from '../lib/firebaseClient';
import { doc, getDoc } from 'firebase/firestore';
import { logAudit } from '../services/audits';
import { logAction } from '../services/logs';
import { ensureSignedIn as ensureSignedInAuth } from '../services/authHelper';

interface ScannerParams {
  videoEl: HTMLVideoElement;
  cameraSelectEl?: HTMLSelectElement | null;
  statusEl?: HTMLElement | null;
  navigate?: (path: string) => void;
}

export function createScanner({ videoEl, cameraSelectEl, statusEl, navigate }: ScannerParams) {
  let scanner: BrowserQRCodeReader | null = null;
  let scanning = false;
  const setStatus = (msg: string) => { if (statusEl) statusEl.textContent = msg; };

  async function listCameras() {
    const devices = await BrowserQRCodeReader.listVideoInputDevices();
    if (cameraSelectEl) {
      cameraSelectEl.innerHTML = '';
      devices.forEach((d: MediaDeviceInfo) => {
        const opt = document.createElement('option');
        opt.value = d.deviceId;
        opt.textContent = d.label || d.deviceId || 'camera';
        cameraSelectEl.appendChild(opt);
      });
    }
    return devices;
  }

  async function start() {
    await stop();
    
    const reader = new BrowserQRCodeReader();
    scanner = reader;
    scanning = true;

    const preferred = (cameraSelectEl && cameraSelectEl.value) || undefined;
    try {
      await reader.decodeFromVideoDevice(
        preferred, 
        videoEl, 
        (result) => {
          if (result && scanning) {
            const text = result.getText();
            setStatus('Procesando QR…');
            scanning = false;
            handleResult(text);
          }
        }
      );
      setStatus('Escaneando… apunte el QR hacia la cámara.');
    } catch (err) {
      console.error('start reader failed', err);
      setStatus('No s\'ha pogut iniciar la cámara');
      throw err;
    }

    return reader;
  }

  async function stop() {
    scanning = false;
    if (scanner) {
      try {
        // La instancia de BrowserQRCodeReader se limpiará automáticamente
        scanner = null;
        setStatus('Detenido.');
      } catch (e) {
        console.error('Error stopping scanner:', e);
      }
    }
  }

  async function handleResult(resultText: string) {
    try {
      setStatus('Validando sesión…');
      const user = await ensureSignedInAuth();
      await ensureUserProfile(user);

      const payload = parseQrPayload(resultText);
      if (!payload?.id) throw new Error('QR sin ID válido');

      setStatus(`Buscando ${payload.type} ${payload.id}…`);
      const ref = doc(db, payload.type === 'component' ? 'components' : 'pcs', payload.id);
      const snap = await getDoc(ref);

      if (!snap.exists()) {
        setStatus(`No existe ${payload.type} con ID ${payload.id}.`);
        await logAudit({ action: 'qr_open_not_found', target: { type: payload.type || 'pc', id: payload.id || '' } });
        return;
      }

      await logAudit({ action: 'qr_open', target: { type: payload.type || 'pc', id: payload.id || '' }, meta: { src: payload.meta?.src } });

      // Log action
      if (user) {
        await logAction(user, 'QR_SCAN', `Escaneó QR de ${payload.type} ${payload.id}`, payload.id, payload.type === 'pc' ? payload.id : undefined);
      }

      const path = payload.type === 'component' ? `/component/${payload.id}` : `/pc/${payload.id}`;
      if (typeof navigate === 'function') navigate(path);
      else window.location.assign(path);

    } catch (err) {
      console.error(err);
      setStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return { start, stop, listCameras, handleResult, setStatus };
}

export async function scanImageFile(file: File) {
  // BrowserQRCodeReader can decode from image via decodeFromImageElement or decodeFromImage
  // create an image element
  return new Promise<string>((resolve, reject) => {
    const img = document.createElement('img');
    img.onload = async () => {
      try {
        const reader = new BrowserQRCodeReader();
        const url = URL.createObjectURL(file);
        try {
          const result = await (reader as any).decodeFromImageUrl(url);
          resolve(result.getText());
        } catch (err) {
          reject(err);
        } finally {
          URL.revokeObjectURL(url);
        }
      } catch (err) {
        reject(err);
      }
    };
  img.onerror = () => reject(new Error('No s\'ha pogut cargar la imagen'));
    img.src = URL.createObjectURL(file);
  });
}

export function bindAuthStatus(statusEl: HTMLElement | null) {
  // simple bind: show auth status via services/users watch
  try {
    const { watchAuth } = require('../services/users');
    return watchAuth((u: { email: string } | null) => {
      if (!statusEl) return;
      statusEl.textContent = u ? `Listo. Escanea un QR (sesión: ${u.email}).` : 'Inicia sesión para escanear.';
    });
  } catch (e) {
    // ignore
    return () => {};
  }
}
