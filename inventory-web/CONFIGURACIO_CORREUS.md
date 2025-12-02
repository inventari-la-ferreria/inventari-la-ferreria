# Configuració del Sistema de Correus amb Gmail API

Aquest document explica com configurar el sistema d'enviament de correus electrònics utilitzant la Gmail API.

## 📋 Prerequisits

- Compte de Google (Gmail)
- Accés a Google Cloud Console
- Projecte de Firebase configurat

## 🔧 Configuració Pas a Pas

### 1. Configurar Google Cloud Console

1. **Accedir a Google Cloud Console**
   - Ves a [https://console.cloud.google.com](https://console.cloud.google.com)
   - Inicia sessió amb el compte de Google que utilitzaràs per enviar correus

2. **Crear o Seleccionar un Projecte**
   - Si no tens un projecte, crea'n un de nou
   - Recomana't: utilitza el mateix projecte de Firebase

3. **Activar la Gmail API**
   - Al menú de navegació, ves a "APIs i Serveis" → "Biblioteca"
   - Cerca "Gmail API"
   - Fes clic a "Gmail API" i després a "Activar"

4. **Crear Credencials OAuth 2.0**
   - Ves a "APIs i Serveis" → "Credencials"
   - Fes clic a "+ CREAR CREDENCIALS" → "ID de client d'OAuth"
   - Tipus d'aplicació: **Aplicació web**
   - Nom: "Sistema d'Inventari - Correus"
   - **JavaScript origins autoritzats:**
     ```
     http://localhost:5173
     https://el-teu-domini.web.app
     ```
   - **URIs de redirecció autoritzades:**
     ```
     http://localhost:5173
     https://el-teu-domini.web.app
     ```
   - Fes clic a "Crear"
   - **Copia el Client ID** (el necessitaràs més tard)

5. **Crear API Key**
   - A "Credencials", fes clic a "+ CREAR CREDENCIALS" → "Clau d'API"
   - **Copia l'API Key** (la necessitaràs més tard)
   - (Opcional) Restringeix la clau només a Gmail API

6. **Configurar Pantalla de Consentiment OAuth**
   - Ves a "APIs i Serveis" → "Pantalla de consentiment d'OAuth"
   - Tipus d'usuari: **Extern** (per a ús intern, pots usar Intern)
   - Omple la informació obligatòria:
     - Nom de l'aplicació: "Inventari IES La Ferreria"
     - Correu electrònic de suport: el teu email
     - Domini de l'aplicació: (opcional)
   - **Àmbits**: Afegeix l'àmbit `https://www.googleapis.com/auth/gmail.send`
   - Afegeix usuaris de prova si l'app està en mode "Testing"

### 2. Configurar Variables d'Entorn

Crea o edita el fitxer `.env.local` a l'arrel del projecte:

```env
# Gmail API Configuration
VITE_GMAIL_CLIENT_ID=el-teu-client-id.apps.googleusercontent.com
VITE_GMAIL_API_KEY=la-teva-api-key
```

⚠️ **IMPORTANT**: No pujar aquest fitxer a GitHub. Està inclòs a `.gitignore`.

### 3. Configurar el Compte de Gmail

1. **Crear un correu específic per a l'aplicació** (recomanat)
   - Exemple: `inventari@inslaferreria.cat`
   - Aquest serà el compte que s'utilitzarà per enviar tots els correus

2. **Activar l'accés de tercers**
   - Accedeix al compte de Gmail
   - Ves a Configuració → Comptes i importació
   - Assegura't que el compte pot utilitzar aplicacions menys segures (si cal)

### 4. Provar la Configuració

1. **Iniciar l'aplicació en mode desenvolupament:**
   ```bash
   npm run dev
   ```

2. **Accedir a la pàgina d'Administració:**
   - Inicia sessió com a administrador
   - Ves a la pestanya "Administració"
   - Fes clic al botó **"Configurar Correus"**

3. **Autenticar amb Gmail:**
   - Fes clic a "Autenticar amb Gmail"
   - Se t'obrirà una finestra emergent
   - Inicia sessió amb el compte de Gmail configurat
   - Accepta els permisos sol·licitats

4. **Enviar un correu de prova:**
   - Introdueix un correu de destinatari
   - Personalitza l'assumpte i el missatge (opcional)
   - Fes clic a "Enviar Prova"
   - Comprova que el correu s'ha rebut correctament

## 📧 Funcionalitats Implementades

El sistema pot enviar els següents tipus de correus:

### 1. **Invitacions d'Usuaris**
```typescript
import { sendInvitationEmail } from '@/services/emailService';

await sendInvitationEmail('usuari@inslaferreria.cat', 'CODIGO123');
```

### 2. **Notificacions d'Incidències**
```typescript
import { sendIncidentNotification } from '@/services/emailService';

await sendIncidentNotification(
  'tecnic@inslaferreria.cat',
  'PC-A101',
  'Pantalla no funciona',
  'La pantalla del PC de l\'aula A101 no s\'encén'
);
```

### 3. **Notificacions de Manteniment**
```typescript
import { sendMaintenanceNotification } from '@/services/emailService';

await sendMaintenanceNotification(
  'tecnic@inslaferreria.cat',
  'Router-B201',
  '25/11/2025'
);
```

### 4. **Correus Personalitzats**
```typescript
import { sendEmail } from '@/services/emailService';

await sendEmail({
  to: 'destinatari@inslaferreria.cat',
  subject: 'Assumpte del correu',
  body: '<h1>Contingut HTML</h1><p>Text del correu</p>',
  isHtml: true
});
```

## 🔒 Seguretat

- **No compartir les credencials**: El Client ID i l'API Key són sensibles
- **Úsde variables d'entorn**: Sempre utilitzar `.env.local` per a desenvolupament
- **Autenticació OAuth**: Cada usuari haurà d'autenticar-se amb el seu propi compte
- **Àmbits limitats**: Només demanem permís per enviar correus (`gmail.send`)

## 🚀 Desplegar a Producció

Quan despleguis a Firebase Hosting o un altre servei:

1. **Afegir el domini de producció** a:
   - JavaScript origins autoritzats
   - URIs de redirecció autoritzades

2. **Configurar les variables d'entorn** al servei d'hosting

3. **Verificar el domini** a Google Cloud Console (si és necessari)

## ❓ Resolució de Problemes

### Error: "API key not valid"
- Verifica que l'API Key sigui correcta a `.env.local`
- Comprova que la Gmail API estigui activada
- Regenera l'API Key si cal

### Error: "Access blocked"
- Assegura't que el domini estigui autoritzat a Google Cloud Console
- Comprova que l'app estigui en mode "Testing" o "Production"
- Afegeix usuaris de prova si l'app està en mode "Testing"

### Error: "Popup blocked"
- Permet les finestres emergents al navegador
- Prova amb un altre navegador

### No es reben els correus
- Comprova la carpeta de spam
- Verifica que el compte de Gmail tingui permisos
- Revisa els logs del navegador (F12 → Console)

## 📝 Notes Addicionals

- **Límits de Gmail API**: 
  - Usuari estàndard: 100 correus/dia
  - Workspace: 1500 correus/dia
  
- **Alternatives**: Si necessites enviar molts correus, considera:
  - SendGrid (té un pla gratuït de 100 correus/dia)
  - Mailgun
  - Amazon SES

- **Desenvolupament**: En mode desenvolupament, pots utilitzar un compte de Gmail personal. En producció, utilitza un compte específic del centre.

## 🆘 Suport

Si tens problemes amb la configuració, contacta amb l'equip de desenvolupament o consulta:
- [Documentació de Gmail API](https://developers.google.com/gmail/api)
- [Google Cloud Console Help](https://cloud.google.com/support)
