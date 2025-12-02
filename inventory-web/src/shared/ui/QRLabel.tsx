import React, { useRef, useEffect } from 'react';
import QRCode from 'qrcode';
import './QRLabel.css';

interface QRLabelProps {
  idActivo: string;
  qrData: string;
  centro?: string;
  aula?: string;
  widthCm?: number;
  heightCm?: number;
}

export const QRLabel: React.FC<QRLabelProps> = ({
  idActivo,
  qrData,
  centro = 'INSTITUT LA FERRERIA',
  aula,
  widthCm = 7,
  heightCm = 3.5
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current && qrData) {
      QRCode.toCanvas(canvasRef.current, qrData, {
        width: 120,
        margin: 0,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
    }
  }, [qrData]);

  const labelStyle = {
    width: `${widthCm}cm`,
    height: `${heightCm}cm`
  };

  return (
    <div className="qr-label" style={labelStyle}>
      <div className="qr-label-container">
        <div className="qr-label-qr">
          <canvas ref={canvasRef} />
        </div>
        <div className="qr-label-text">
          <div className="qr-label-id">
            <span className="qr-label-id-label">ID_Actiu:</span>
            <span className="qr-label-id-value">{idActivo}</span>
          </div>
          <div className="qr-label-center">
            {centro}
          </div>
          {aula && (
            <div className="qr-label-classroom">
              <span className="qr-label-classroom-label">Aula:</span>
              <span className="qr-label-classroom-value">{aula}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
