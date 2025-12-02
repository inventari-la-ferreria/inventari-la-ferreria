/**
 * Función para enviar correos electrónicos a través de un servidor SMTP externo.
 * NO usa Gmail API, OAuth, ni EmailJS.
 * Solo realiza una llamada fetch a un servidor backend externo.
 */

// Paràmetres per enviar un correu
export interface SendMailParams {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

interface SendMailResponse {
  success: boolean;
  message?: string;
  error?: string;
  messageId?: string;
}

/**
 * Envía un correo electrónico a través del servidor SMTP externo.
 * 
 * @param params - Parámetros del correo (destinatario, asunto, contenido HTML)
 * @returns Respuesta del servidor
 * @throws Error si la petición falla o las variables de entorno no están configuradas
 */
import { API_URL } from '../config/api';

const mailApiKey = import.meta.env.VITE_MAIL_API_KEY;

if (!mailApiKey) {
  // Avisar en consola si falta la API key (entorn dev no configurat)
  // eslint-disable-next-line no-console
  console.warn('⚠️ VITE_MAIL_API_KEY no definida. Revise la configuració del correu.');
}

export async function sendMail({ to, subject, text, html }: SendMailParams): Promise<SendMailResponse> {
  if (!mailApiKey) {
    // eslint-disable-next-line no-console
    console.warn('⚠️ Servei de correu no configurat. No s\'enviarà el correu.');
    return { success: false, error: 'Servei de correu no configurat' };
  }

  const url = `${API_URL}/sendMail`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': mailApiKey,
      },
      body: JSON.stringify({ to, subject, text, html }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Error HTTP: ${response.status}`);
    }

    return await response.json();
  } catch (error: any) {
    const isNetwork = error instanceof TypeError;
    // eslint-disable-next-line no-console
    console.error('Error al enviar el correu:', error);
    if (isNetwork) {
      throw new Error("No s'ha pogut connectar amb el servidor de correu (possibles problemes de CORS o servidor offline).");
    }
    throw new Error(error?.message || 'Error desconegut enviant el correu');
  }
}
