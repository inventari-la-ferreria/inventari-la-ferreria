# Sistema de Correos - Guía Rápida

## ✅ ¿Qué se ha implementado?

El sistema ahora puede **enviar correos electrónicos** usando la **Gmail API** (gratuita).

### Archivos Creados

1. **`src/services/emailService.ts`** - Servicio principal de correos con funciones:
   - `initGmailAPI()` - Inicializa la API de Gmail
   - `sendEmail()` - Envía correos personalizados
   - `sendInvitationEmail()` - Envía invitaciones a nuevos usuarios
   - `sendIncidentNotification()` - Notifica sobre incidencias
   - `sendMaintenanceNotification()` - Notifica mantenimientos programados

2. **`src/modules/admin/components/EmailConfigDialog.tsx`** - Interfaz para:
   - Autenticar con Gmail
   - Probar el envío de correos
   - Ver estado de la configuración

3. **`CONFIGURACIO_CORREUS.md`** - Documentación completa en catalán

## 🚀 Cómo Empezar

### Paso 1: Configurar Google Cloud Console

1. Ve a [Google Cloud Console](https://console.cloud.google.com)
2. Activa **Gmail API**
3. Crea credenciales **OAuth 2.0** (tipo: Aplicación web)
4. Crea una **API Key**

### Paso 2: Configurar Variables de Entorno

Crea `.env.local` con:

```env
VITE_GMAIL_CLIENT_ID=tu-client-id.apps.googleusercontent.com
VITE_GMAIL_API_KEY=tu-api-key
```

### Paso 3: Probar

1. Inicia la app: `npm run dev`
2. Ve a **Administración** → **Configurar Correus**
3. Autentica con Gmail
4. Envía un correo de prueba

## 📧 Usar el Sistema de Correos

### En tu código:

```typescript
import { sendEmail, sendInvitationEmail } from '@/services/emailService';

// Correo simple
await sendEmail({
  to: 'usuario@ejemplo.com',
  subject: 'Hola',
  body: 'Este es un mensaje de prueba'
});

// Invitación
await sendInvitationEmail('nuevo@inslaferreria.cat');
```

## 💡 Ventajas de Usar Gmail API

- ✅ **Gratis** (hasta 100 correos/día por usuario)
- ✅ **Sin servidor** (todo desde el navegador)
- ✅ **Seguro** (OAuth 2.0)
- ✅ **Fácil de configurar**

## ⚠️ Importante

- El **Client ID** y la **API Key** deben estar en `.env.local` (no subir a GitHub)
- Cada administrador debe **autenticar** con su cuenta de Gmail
- El correo se enviará **desde la cuenta autenticada**

## 📖 Documentación Completa

Lee `CONFIGURACIO_CORREUS.md` para instrucciones detalladas en catalán.
