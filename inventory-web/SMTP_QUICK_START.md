# Sistema SMTP - Guía de Inicio Rápido ⚡

## ✅ ¿Qué se ha implementado?

Sistema completo de envío de correos con **Nodemailer + SMTP de Gmail**.

## 📁 Archivos Creados

### Backend/Servicios
- `src/lib/mailer.ts` - Configuración del transporter SMTP
- `src/lib/sendMail.ts` - Función principal para enviar correos
- `src/lib/emailTemplates.ts` - Sistema de renderizado de plantillas

### Plantillas HTML
- `emails/templates/baseTemplate.html` - Layout base
- `emails/templates/verifyEmail.html` - Verificación de cuenta
- `emails/templates/resetPassword.html` - Reset de contraseña
- `emails/templates/notification.html` - Notificaciones generales

### Interfaz de Usuario
- `src/modules/admin/components/SMTPTestDialog.tsx` - Diálogo de pruebas

### Documentación
- `emails/README.md` - Documentación técnica completa
- `.env.example` - Actualizado con variables SMTP

## 🚀 Configuración Rápida (3 Pasos)

### 1. Añadir Variables de Entorno

Crea/edita `.env.local`:

```env
VITE_MAIL_HOST=smtp.gmail.com
VITE_MAIL_PORT=465
VITE_MAIL_USER=inventari@inslaferreria.cat
VITE_MAIL_PASS=jhhdzpdxhizzgfqs
```

### 2. Instalar Dependencias

```bash
npm install nodemailer
npm install -D @types/nodemailer
```

### 3. Probar el Sistema

1. Ejecuta: `npm run dev`
2. Ve a **Administración** → **Test SMTP**
3. Haz clic en "Verificar Connexió"
4. Introduce un email y envía una prueba

## 💻 Usar en tu Código

### Enviar Correo Simple

```typescript
import { sendMail } from '@/lib/sendMail';

await sendMail({
  to: 'usuario@ejemplo.com',
  subject: 'Hola desde el sistema',
  html: '<h1>¡Funciona!</h1><p>Este es un correo de prueba.</p>'
});
```

### Usar Plantilla

```typescript
import { renderEmailTemplate } from '@/lib/emailTemplates';
import { sendMail } from '@/lib/sendMail';

const html = await renderEmailTemplate('verifyEmail', {
  USER_NAME: 'Juan',
  VERIFICATION_LINK: 'https://app.com/verify?token=xyz',
  TITLE: 'Verifica tu cuenta'
});

await sendMail({
  to: 'juan@ejemplo.com',
  subject: 'Verifica tu cuenta',
  html
});
```

## 🔐 Obtener Contraseña de Aplicación

1. Abre [Google Account](https://myaccount.google.com/)
2. **Seguridad** → **Verificación en 2 pasos** (activarla)
3. **Contraseñas de aplicaciones**
4. Selecciona "Correo" → "Otro dispositivo"
5. Nombra: "Inventari Web"
6. Copia la contraseña de 16 caracteres → pégala en `VITE_MAIL_PASS`

## 📧 Plantillas Disponibles

| Plantilla | Uso | Variables Principales |
|-----------|-----|----------------------|
| `verifyEmail` | Verificar cuenta | `USER_NAME`, `VERIFICATION_LINK` |
| `resetPassword` | Resetear contraseña | `USER_NAME`, `RESET_LINK` |
| `notification` | Notificaciones | `NOTIFICATION_TITLE`, `NOTIFICATION_MESSAGE` |

## 🎯 Funcionalidades Listas

✅ **Transporter SMTP configurado** (mailer.ts)  
✅ **Función reutilizable** para enviar correos (sendMail.ts)  
✅ **Sistema de plantillas** con variables (emailTemplates.ts)  
✅ **Verificación de conexión** (mailer.verify())  
✅ **Diálogo de pruebas** en la UI (SMTPTestDialog)  
✅ **Plantillas HTML** para casos comunes  
✅ **Validación de parámetros** y manejo de errores  
✅ **Documentación completa** (emails/README.md)

## 🔍 Verificar que Funciona

### En la Consola del Navegador

```typescript
import { verifyMailerConnection } from '@/lib/mailer';
const ok = await verifyMailerConnection();
// Debería mostrar: ✅ SMTP connectat correctament
```

### Enviar Correo de Prueba

```typescript
import { sendTestMail } from '@/lib/sendMail';
await sendTestMail('tu-email@ejemplo.com');
// Revisa tu bandeja de entrada
```

## ⚠️ Importante

- **NUNCA** subir `.env.local` a Git
- Usar **contraseña de aplicación** (no la contraseña normal de Gmail)
- El puerto **465** usa SSL (secure: true)
- Las plantillas usan **estilos inline** (requerido para emails)

## 📚 Documentación Completa

Lee `emails/README.md` para:
- Crear nuevas plantillas
- Ejemplos avanzados
- Resolución de problemas
- Buenas prácticas

## 🎉 ¡Listo!

El sistema está completamente funcional. Solo necesitas:
1. Configurar las variables de entorno
2. Probar con el diálogo de test
3. Empezar a enviar correos

Para dudas técnicas, consulta `emails/README.md`.
