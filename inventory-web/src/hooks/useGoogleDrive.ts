import { useState, useEffect } from 'react';
import { initializeDriveService } from '../services/driveService';

let scriptsLoaded = false;
let scriptsLoading = false;
const loadCallbacks: Array<() => void> = [];

export const useGoogleDrive = (shouldLoad: boolean) => {
  const [isReady, setIsReady] = useState(scriptsLoaded);

  useEffect(() => {
    if (!shouldLoad || scriptsLoaded || scriptsLoading) {
      if (scriptsLoaded) setIsReady(true);
      return;
    }

    scriptsLoading = true;
    console.log('🔄 Cargando scripts de Google Drive...');

    // Configurar stubs
    window.__gapiLoaded = false;
    window.__gisLoaded = false;
    window.__onGapiLoadedCallback = undefined;
    window.__onGisLoadedCallback = undefined;

    window.gapiLoaded = function () {
      console.log('✅ GAPI cargado');
      window.__gapiLoaded = true;
      if (window.__onGapiLoadedCallback) {
        try {
          window.__onGapiLoadedCallback();
        } catch (e) {
          console.error('Error en callback de GAPI:', e);
        }
      }
      checkBothLoaded();
    };

    window.gisLoaded = function () {
      console.log('✅ GIS cargado');
      window.__gisLoaded = true;
      if (window.__onGisLoadedCallback) {
        try {
          window.__onGisLoadedCallback();
        } catch (e) {
          console.error('Error en callback de GIS:', e);
        }
      }
      checkBothLoaded();
    };

    const checkBothLoaded = () => {
      if (window.__gapiLoaded && window.__gisLoaded) {
        scriptsLoaded = true;
        scriptsLoading = false;
        console.log('✅ Google Drive API lista');
        
        // Inicializar el servicio de Drive
        initializeDriveService().then(() => {
          setIsReady(true);
          loadCallbacks.forEach(cb => cb());
          loadCallbacks.length = 0;
        }).catch(err => {
          console.error('❌ Error al inicializar Drive service:', err);
          scriptsLoading = false;
        });
      }
    };

    // Cargar GAPI
    const gapiScript = document.createElement('script');
    gapiScript.src = 'https://apis.google.com/js/api.js';
    gapiScript.async = true;
    gapiScript.defer = true;
    gapiScript.onload = () => window.gapiLoaded();
    document.head.appendChild(gapiScript);

    // Cargar GIS
    const gisScript = document.createElement('script');
    gisScript.src = 'https://accounts.google.com/gsi/client';
    gisScript.async = true;
    gisScript.defer = true;
    gisScript.onload = () => window.gisLoaded();
    document.head.appendChild(gisScript);

    // Timeout de seguridad
    setTimeout(() => {
      if (!scriptsLoaded) {
        console.error('❌ Timeout al cargar scripts de Google Drive');
        scriptsLoading = false;
      }
    }, 10000);

  }, [shouldLoad]);

  return isReady;
};
