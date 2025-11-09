// Google Drive OAuth configuration
export const GOOGLE_DRIVE_CONFIG = {
  // Estas credenciales deberán ser reemplazadas con las tuyas
  clientId: import.meta.env.VITE_GOOGLE_DRIVE_CLIENT_ID,
  apiKey: import.meta.env.VITE_GOOGLE_DRIVE_API_KEY,
  scope: 'https://www.googleapis.com/auth/drive.file',
  discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest']
};