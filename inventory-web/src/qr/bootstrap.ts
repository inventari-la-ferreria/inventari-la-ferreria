import { createScanner, scanImageFile, bindAuthStatus } from './scanner';

export function mountScanner({ mount = document.getElementById('qr-section'), navigate }: { mount?: HTMLElement | null; navigate?: (path: string) => void } = {}) {
  if (!mount) return null;

  const videoEl = mount.querySelector('#qr-video') as HTMLVideoElement;
  const btnStart = mount.querySelector('#btn-start') as HTMLButtonElement;
  const btnStop = mount.querySelector('#btn-stop') as HTMLButtonElement;
  const camSelect = mount.querySelector('#camera-select') as HTMLSelectElement;
  const statusEl = mount.querySelector('#qr-status') as HTMLElement;
  const fileInput = mount.querySelector('#qr-file') as HTMLInputElement;

  const sc = createScanner({ videoEl, cameraSelectEl: camSelect, statusEl, navigate });

  btnStart?.addEventListener('click', async () => {
    statusEl.textContent = 'Preparando cámara…';
    await sc.listCameras();
    await sc.start();
    btnStop.disabled = false;
  });

  btnStop?.addEventListener('click', async () => {
    await sc.stop();
    btnStop.disabled = true;
  });

  fileInput?.addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    statusEl.textContent = 'Leyendo imagen…';
    try {
      const text = await scanImageFile(file);
      sc.setStatus('Procesando QR…');
      await sc.handleResult(text);
    } catch {
      statusEl.textContent = 'No se detectó un QR válido en la imagen.';
    }
  });

  bindAuthStatus(statusEl);
  return sc;
}

if (typeof document !== 'undefined' && document.getElementById('qr-section')) {
  mountScanner({ mount: document.getElementById('qr-section') });
}
