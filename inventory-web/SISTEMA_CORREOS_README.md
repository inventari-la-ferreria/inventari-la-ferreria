# 📧 Sistema de Envío de Correos - Documentación

## ✅ Sistema Limpio e Implementado

El proyecto ha sido **completamente limpiado** de sistemas anteriores (Gmail API, OAuth, EmailJS, Nodemailer frontend, etc.) y ahora usa un enfoque profesional:

- ✅ **Frontend limpio**: Solo llama a un servidor SMTP externo
- ✅ **Sin dependencias innecesarias**: No usa Gmail API, gapi-script, ni EmailJS
- ✅ **Función universal**: `sendMail()` como wrapper único
- ✅ **Preparado para producción**: Variables de entorno configurables

---

## 🚀 Cómo Usar el Sistema

### 1. Configurar Variables de Entorno

En el archivo `.env` del frontend, configura:

```env
VITE_MAIL_SERVER_URL="https://tu-servidor-smtp.com"
VITE_MAIL_API_KEY="tu_api_key_secreta"
```

⚠️ **IMPORTANTE**: Estas variables apuntan a un **servidor backend externo Node.js** que debes crear tú (o ya tener creado).

---

### 2. Usar la Función `sendMail()` en Tu Código

```typescript
import { sendMail } from '@/lib/sendMail';

// Ejemplo: Enviar correo de bienvenida
await sendMail({
  to: 'usuario@example.com',
  subject: 'Bienvenido al Sistema',
  html: '<h1>Hola</h1><p>Bienvenido al sistema de inventario</p>'
});
```

---

### 3. Probar el Sistema desde la Web

1. Inicia el frontend: `npm run dev`
2. Ve a la página **Admin**
3. Haz clic en **🔧 Test SMTP**
4. Introduce un email de destinatario
5. Haz clic en **Enviar Correu de Prova**

---

## 📁 Estructura del Código

```
src/
├── lib/
│   └── sendMail.ts                 # Función universal para enviar correos
└── modules/
    └── admin/
        └── components/
            └── SMTPTestDialog.tsx  # Interfaz de prueba
```

---

## 🔧 Especificación de la API del Servidor Backend

Tu servidor backend Node.js (externo a este proyecto) debe implementar este endpoint:

### `POST /api/sendMail`

**Headers:**
```
Content-Type: application/json
x-api-key: <TU_API_KEY>
```

**Body:**
```json
{
  "to": "destinatario@example.com",
  "subject": "Asunto del correo",
  "html": "<h1>Contenido HTML</h1>"
}
```

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "message": "Correo enviado correctamente"
}
```

**Respuesta de error (400/500):**
```json
{
  "success": false,
  "error": "Descripción del error"
}
```

---

## 🎯 Integración en Diferentes Partes de la Web

### Ejemplo 1: Enviar notificación cuando se retira un PC

```typescript
import { sendMail } from '@/lib/sendMail';

async function notifyPCWithdrawal(userEmail: string, pcName: string) {
  await sendMail({
    to: userEmail,
    subject: `✅ PC ${pcName} retirat correctament`,
    html: `
      <h2>Confirmació de retirada</h2>
      <p>El PC <strong>${pcName}</strong> ha estat retirat del sistema.</p>
      <p>Data: ${new Date().toLocaleString('ca-ES')}</p>
    `
  });
}
```

### Ejemplo 2: Enviar invitación a nuevo usuario

```typescript
import { sendMail } from '@/lib/sendMail';

async function sendInvitation(email: string, role: string) {
  await sendMail({
    to: email,
    subject: 'Invitació al Sistema d\'Inventari',
    html: `
      <h1>Has estat convidat!</h1>
      <p>Has estat convidat al sistema d'inventari amb el rol de <strong>${role}</strong>.</p>
      <p>Fes clic al següent enllaç per registrar-te:</p>
      <a href="https://tu-app.com/register">Registrar-me</a>
    `
  });
}
```

### Ejemplo 3: Notificar incidencia

```typescript
import { sendMail } from '@/lib/sendMail';

async function notifyIncident(adminEmail: string, assetName: string, description: string) {
  await sendMail({
    to: adminEmail,
    subject: '⚠️ Nova incidència reportada',
    html: `
      <h2>Incidència al sistema</h2>
      <p><strong>Actiu:</strong> ${assetName}</p>
      <p><strong>Descripció:</strong> ${description}</p>
      <p><strong>Data:</strong> ${new Date().toLocaleString('ca-ES')}</p>
    `
  });
}
```

---

## 🔒 Seguridad

- ✅ **API Key protegida**: Solo se envía en el header, nunca en la URL
- ✅ **Backend externo**: Las credenciales SMTP están fuera del frontend
- ✅ **Variables de entorno**: No se suben credenciales a Git
- ✅ **Validación**: El servidor backend debe validar el API key

---

## ❌ Lo que se Eliminó del Proyecto

### Dependencias eliminadas:
- `nodemailer`
- `gapi-script`
- `@types/gapi`
- `@types/gapi.auth2`
- `@types/nodemailer`

### Archivos eliminados:
- `server/` (servidor Express interno)
- `scripts/mailer.cjs`
- `scripts/test_mail.cjs`
- `src/services/mailAPI.ts`
- `src/services/gmailAPI.ts`
- `src/services/emailService.ts`
- `src/lib/mailer.ts`
- `src/lib/emailTemplates.ts`
- `src/modules/admin/components/EmailConfigDialog.tsx`
- `emails/` (plantillas antiguas)
- Documentación antigua

### Código eliminado:
- ❌ Gmail API
- ❌ OAuth2
- ❌ SMTP desde el frontend
- ❌ Nodemailer en el frontend
- ❌ EmailJS
- ❌ Servidores Express internos

---

## ✅ Lo que Quedó (Sistema Limpio)

- ✅ `src/lib/sendMail.ts` - Función universal
- ✅ `src/modules/admin/components/SMTPTestDialog.tsx` - Interfaz de prueba
- ✅ Variables de entorno: `VITE_MAIL_SERVER_URL` y `VITE_MAIL_API_KEY`

---

## 🎯 Próximos Pasos

1. **Crea tu servidor backend Node.js** con el endpoint `/api/sendMail`
2. **Configura las variables de entorno** en `.env`
3. **Prueba el sistema** desde la página Admin
4. **Integra `sendMail()`** donde necesites enviar correos

---

## 📞 Soporte

Si necesitas ayuda para crear el servidor backend Node.js, pídelo. El frontend ya está **100% listo** para conectarse.

---

**✅ Proyecto limpio, profesional y listo para producción** 🚀
