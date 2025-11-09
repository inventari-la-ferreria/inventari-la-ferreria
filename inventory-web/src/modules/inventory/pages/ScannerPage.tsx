import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { mountScanner } from '../../../qr/bootstrap';

export const ScannerPage = () => {
  const navigate = useNavigate();

  useEffect(() => {
  const sc = mountScanner(({ mount: document.getElementById('qr-section'), navigate } as any));
    return () => {
      if (sc && typeof sc.stop === 'function') sc.stop();
    };
  }, [navigate]);

  return (
    <section id="qr-section" style={{ padding: 16 }}>
      <video id="qr-video" playsInline muted style={{ width: '100%', maxWidth: 800, borderRadius: 8 }} />
      <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
        <button id="btn-start">Iniciar cámara</button>
        <button id="btn-stop" disabled>Detener</button>
        <select id="camera-select"></select>
      </div>
      <p id="qr-status">Esperando…</p>
      <div style={{ marginTop: 12 }}>
        <input type="file" id="qr-file" accept="image/*" />
      </div>
    </section>
  );
};
