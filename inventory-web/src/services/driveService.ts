interface UploadFileResponse {
  fileId: string;
  fileUrl: string;
  webViewLink?: string; // URL para abrir en Google Drive
}

const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest';
const SCOPES = 'https://www.googleapis.com/auth/drive.file';

declare global {
  interface Window {
    gapi: any;
    google: any;
    gapiLoaded: () => void;
    gisLoaded: () => void;
    __gapiLoaded?: boolean;
    __gisLoaded?: boolean;
    __onGapiLoadedCallback?: () => void;
    __onGisLoadedCallback?: () => void;
  }
}

let tokenClient: any;
let gapiInited = false;
let gisInited = false;

// Función pública para inicializar manualmente el servicio
export async function initializeDriveService() {
  if (gapiInited && gisInited) {
    console.log('⚠️ Drive service ya está inicializado');
    return;
  }

  console.log('🔧 Inicializando Drive service manualmente...');

  if (window.__gapiLoaded && window.gapi && !gapiInited) {
    await initializeGapiClient();
  }

  if (window.__gisLoaded && window.google && !gisInited) {
    handleGisLoad();
  }
}

async function initializeGapiClient() {
  try {
    if (!window.gapi) {
      console.error('GAPI no est� disponible');
      return;
    }

    console.log('Carregant...iente GAPI...');
    await new Promise((resolve, reject) => {
      window.gapi.load('client', {
        callback: resolve,
        onerror: reject,
        timeout: 5000,
        ontimeout: () => reject(new Error('Timeout al cargar gapi.client'))
      });
    });

    console.log('Inicialitzant client GAPI...');
    await window.gapi.client.init({
      discoveryDocs: [DISCOVERY_DOC],
    });

    gapiInited = true;
    maybeEnableButtons();
    console.log('Client GAPI inicialitzat correctament');
  } catch (error) {
    console.error('Error en inicializar el cliente GAPI:', error);
    throw error;
  }
}

// Registrar callback para la carga del script GAPI. index.html define un stub que llama a
// `gapiLoaded()`; ese stub apunta a estas banderas y callbacks. Si el script ya llam� a
// onload antes de que se ejecute este m�dulo, detectamos el flag y llamamos inmediatamente.
window.__onGapiLoadedCallback = initializeGapiClient;
if (window.__gapiLoaded) {
  // el script GAPI ya carg�
  try {
    initializeGapiClient();
  } catch (e) {
    console.error(e);
  }
}

function handleGisLoad() {
  try {
    console.log('Inicialitzant client OAuth...');

    // Intentar obtener el email del usuario de Firebase Auth si está disponible
    let loginHint: string | undefined;
    try {
      const firebaseAuth = (window as any).__firebaseAuth;
      if (firebaseAuth?.currentUser?.email) {
        loginHint = firebaseAuth.currentUser.email;
        console.log('Utilitzant email de Firebase per a Drive:', loginHint);
      }
    } catch {
      // No hay usuario de Firebase, continuar sin hint
    }

    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: () => { }, // Ser� reemplazado antes de solicitar el token
      ...(loginHint ? { hint: loginHint } : { hint: '@inslaferreria.cat' }),
      hosted_domain: 'inslaferreria.cat',
      error_callback: (err: Error) => {
        console.error('Error en OAuth:', err);
      }
    });
    gisInited = true;
    maybeEnableButtons();
  } catch (error) {
    console.error('Error en inicializar el cliente OAuth:', error);
  }
}

window.__onGisLoadedCallback = handleGisLoad;
if (window.__gisLoaded) {
  try {
    handleGisLoad();
  } catch (e) {
    console.error(e);
  }
}

async function maybeEnableButtons() {
  if (gapiInited && gisInited) {
    // Inicialitzaci� completada
    console.log('API de Google Drive inicialitzada');

    // NO solicitar token automáticamente aquí para evitar conflictos con Firebase Auth
    // El token se solicitará cuando sea necesario (en uploadToDrive o authenticate)
    console.log('Token de Drive se sol·licitarà quan sigui necessari');
  }
}

// Helper para obtener un access_token v�lido (usa tokenClient si hace falta)
async function getAccessToken(): Promise<string> {
  console.log('getAccessToken: comprovant token existent...');
  const existing = window.gapi && window.gapi.client ? window.gapi.client.getToken?.() : null;
  if (existing && existing.access_token) {
    console.log('getAccessToken: utilitzant token existent');
    return existing.access_token;
  }

  if (!tokenClient) throw new Error('Token client no inicializado');

  return new Promise<string>((resolve, reject) => {
    try {
      console.log('getAccessToken: sol�licitant nou token...');
      tokenClient.callback = (resp: any) => {
        if (resp && resp.access_token) {
          try {
            if (window.gapi && window.gapi.client && typeof window.gapi.client.setToken === 'function') {
              window.gapi.client.setToken({ access_token: resp.access_token });
              console.log('getAccessToken: token guardado en gapi.client');
            }
          } catch (e) {
            console.warn('No fue posible setear el token en gapi.client:', e);
          }
          console.log('getAccessToken: token obtenido correctamente');
          resolve(resp.access_token);
        } else {
          console.error('getAccessToken: No es recibi� access_token en la respuesta');
          reject(new Error('No es obtuvo access_token'));
        }
      };
      // Pedimos consentimiento expl�cito porque quiz� nunca hubo token
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (err) {
      console.error('getAccessToken: Error en solicitar token:', err);
      reject(err);
    }
  });
}

// Funci�n para autenticar y obtener acceso
const authenticate = async () => {
  // Espera hasta que el tokenClient est� listo (script GIS inicializado)
  const waitForTokenClientReady = async (timeoutMs = 10000) => {
    const start = Date.now();
    while (true) {
      if (tokenClient && typeof tokenClient.requestAccessToken === 'function') return;
      if (Date.now() - start > timeoutMs) {
        throw new Error('Tiempo de espera agotado: el cliente OAuth No es inicializ�. Aseg�rate de que el script de Google Identity se haya cargado y que CLIENT_ID est� correcto.');
      }
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 200));
    }
  };

  await waitForTokenClientReady();

  return new Promise((resolve, reject) => {
    try {
      tokenClient.callback = (resp: any) => {
        if (resp && resp.error) {
          console.error('Error de autenticaci�n:', resp.error);
          reject(new Error('Error durante la autenticaci�n con Google'));
          return;
        }

        if (resp && resp.access_token) {
          // Asegurar que gapi.client tenga el token para llamadas posteriores
          try {
            if (window.gapi && window.gapi.client && typeof window.gapi.client.setToken === 'function') {
              window.gapi.client.setToken({ access_token: resp.access_token });
            }
          } catch (e) {
            console.warn('No fue posible setear el token en gapi.client:', e);
          }
          resolve(resp);
        } else {
          reject(new Error('No es recibi� access_token'));
        }
      };

      const token = window.gapi && window.gapi.client ? window.gapi.client.getToken() : null;
      if (!token) {
        console.log('sol�licitant nou token (consent)...');
        tokenClient.requestAccessToken({ prompt: 'consent' });
      } else {
        console.log('Intentando obtener token silenciosamente...');
        // Intentar obtener token sin forzar el prompt; si no funciona, el callback devolver� error
        tokenClient.requestAccessToken({ prompt: 'none' });
      }
    } catch (err) {
      console.error('Error en el proceso de autenticaci�n:', err);
      reject(new Error('Error durante el proceso de autenticaci�n'));
    }
  });
};

// Carpeta ra�z donde se crear�n las subcarpetas de PCs
const ROOT_FOLDER_ID = '1PJrCEVF36emP6VwxNye2xj9CxHLs083I';

export const uploadToDrive = async (
  file: File,
  pcId: string,
  fileName?: string,
  parentFolderId: string = ROOT_FOLDER_ID,
  folderPrefix: string = 'PC'
): Promise<UploadFileResponse> => {
  try {
    await authenticate();

    // 1. Crear o obtener la carpeta del PC usando REST (no depender de gapi.client.drive)
    const pcFolderName = `${folderPrefix}_${pcId}_Incidencias`;
    let pcFolderId: string | undefined;

    try {
      const accessToken = await getAccessToken();

      // Buscar carpeta por nombre
      const q = `name='${pcFolderName.replace(/'/g, "\\'")}' and mimeType='${FOLDER_MIME_TYPE}' and trashed=false`;
      const searchRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      if (!searchRes.ok) {
        const txt = await searchRes.text();
        console.error('Error buscando carpeta en Drive:', txt);
        throw new Error('Fall� la b�squeda de carpeta en Drive');
      }

      const searchJson = await searchRes.json();
      if (searchJson.files && searchJson.files.length > 0) {
        pcFolderId = searchJson.files[0].id as string;
      } else {
        // Crear carpeta
        const createRes = await fetch(`https://www.googleapis.com/drive/v3/files?fields=id`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: pcFolderName,
            mimeType: FOLDER_MIME_TYPE,
            parents: parentFolderId ? [parentFolderId] : undefined,
          }),
        });

        if (!createRes.ok) {
          const txt = await createRes.text();
          console.error('Error creant carpeta a Drive:', txt);
          throw new Error('No s\'ha pogut crear la carpeta');
        }

        const createJson = await createRes.json();
        pcFolderId = createJson.id as string;
      }

      if (!pcFolderId) throw new Error('No s\'ha pogut obtener/crear la carpeta en Drive');

      // 2. Pujar el archivo (multipart) usando fetch
      const metadata = {
        name: fileName || `${Date.now()}_${file.name}`,
        parents: [pcFolderId],
        mimeType: file.type || 'application/octet-stream',
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', file);

      const uploadAccessToken = await getAccessToken();
      const uploadResponse = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink,webContentLink,thumbnailLink',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${uploadAccessToken}` },
          body: form,
        }
      );

      if (!uploadResponse.ok) {
        const txt = await uploadResponse.text();
        console.error('Error en Pujar el archivo a Drive:', txt);
        throw new Error('Error en Pujar el archivo a Drive');
      }

      const result = await uploadResponse.json();
      if (!result.id) {
        throw new Error('Error en obtener la informaci�n del archivo subido');
      }

      // 3. Configurar permisos para que cualquiera con el enlace pueda ver (REST)
      const permRes = await fetch(`https://www.googleapis.com/drive/v3/files/${result.id}/permissions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${uploadAccessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'reader', type: 'anyone' }),
      });

      if (!permRes.ok) {
        const txt = await permRes.text();
        console.warn('No s\'ha pogut crear permiso anyone:', txt);
        // no fatal: devolvemos el enlace igual
      }

      // Generar URL de vista directa para imágenes
      // Usar uc?export=view que funciona públicamente sin autenticación
      const directImageUrl = `https://drive.google.com/uc?export=view&id=${result.id}`;

      return {
        fileId: result.id,
        fileUrl: directImageUrl, // Usar URL pública directa
        webViewLink: result.webViewLink, // Para abrir en Google Drive
      };
    } catch (error) {
      console.error('Error en gestionar la carpeta/subida en Drive:', error);
      throw new Error('Error en Pujar el archivo a Google Drive');
    }
  } catch (error) {
    console.error('Error en uploadToDrive:', error);
    throw new Error('Error en Pujar el archivo a Google Drive');
  }
};
