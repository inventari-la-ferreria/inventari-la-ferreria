# Especificació del Producte - Sistema d'Inventari IES La Ferreria

## 📋 Índex
- [Visió General](#visió-general)
- [Propòsit](#propòsit)
- [Característiques Principals](#característiques-principals)
- [Funcionalitats Detallades](#funcionalitats-detallades)
- [Usuaris i Rols](#usuaris-i-rols)
- [Flux de Treball](#flux-de-treball)
- [Requisits Tècnics](#requisits-tècnics)

---

## 🎯 Visió General

Sistema web de gestió d'inventari especialitzat per a l'administració, seguiment i manteniment d'equips informàtics (PCs, components i accessoris) a l'IES La Ferreria.

**Idioma:** Català (100% de la interfície)  
**Plataforma:** Progressive Web App (PWA)  
**Infraestructura:** Firebase (Firestore, Authentication, Hosting, Storage)

---

## 🎓 Propòsit

### Objectius Principals

1. **Centralitzar la informació** de tots els equips informàtics del centre educatiu
2. **Facilitar el seguiment** de l'estat, ubicació i historial de cada PC
3. **Gestionar incidències** de manera eficient amb sistema de comentaris i prioritats
4. **Registrar actualitzacions** i canvis de components (RAM, CPU, discos, etc.)
5. **Controlar accessoris** (cables, adaptadors, carregadors) assignats a cada equip
6. **Generar informes** automàtics en PDF per documentació i auditories
7. **Proporcionar accés ràpid** mitjançant codis QR per identificació d'equips

### Problemes que Resol

- ❌ **Abans:** Fulls de càlcul desorganitzats, informació dispersa
- ✅ **Després:** Base de dades centralitzada, accessible des de qualsevol dispositiu

- ❌ **Abans:** Dificultat per saber l'estat real dels equips
- ✅ **Després:** Estat visual immediat (OK, Manteniment, Avariat) amb badges de color

- ❌ **Abans:** Pèrdua d'historial de reparacions i canvis
- ✅ **Després:** Historial complet amb dates, usuaris i detalls de cada acció

- ❌ **Abans:** Accessoris perduts o no assignats correctament
- ✅ **Després:** Control total d'accessoris amb assignació a PCs específics

---

## ✨ Característiques Principals

### 1. **Gestió de PCs**

#### Fitxa Completa de PC
- **Identificació:**
  - Etiqueta única (TAG)
  - Marca i model
  - Número de sèrie
  - Ubicació física (aula, despatx, etc.)
  
- **Especificacions tècniques:**
  - Processador (CPU)
  - Memòria RAM
  - Emmagatzematge
  - Targeta gràfica
  - Sistema operatiu
  - Any de compra
  - Preu d'adquisició
  - Proveïdor

- **Estats possibles:**
  - 🟢 **OK** - Funciona correctament
  - 🟡 **Manteniment** - Necessita atenció
  - 🔴 **Avariat** - No funcional

- **Codi QR:**
  - Generat automàticament per cada PC
  - Permet accés ràpid escanejant el codi
  - Emmagatzemat a Firebase Storage

#### Funcions sobre PCs
- ➕ Crear nou PC
- ✏️ Editar informació
- 📋 Duplicar PC (crear còpia amb dades similars)
- 🗑️ Eliminar PC (només admin)
- 🔍 Cercar i filtrar per etiqueta, marca, model, ubicació
- 📊 Vista de llista o targetes
- 📄 Exportar a PDF o CSV
- 📷 Afegir fotografia de l'equip

---

### 2. **Sistema d'Incidències**

#### Creació d'Incidències
Qualsevol usuari autenticat pot reportar incidències sobre un PC:

- **Camps obligatoris:**
  - Títol de la incidència
  - Descripció detallada
  - Prioritat (Baixa / Mitjana / Alta / Crítica)
  
- **Camps opcionals:**
  - Fotografia del problema
  - Etiquetes personalitzades
  - Observacions addicionals

#### Gestió d'Incidències
- **Estats:**
  - 📝 Oberta
  - 🔧 En progrés
  - ✅ Resolta
  - ❌ Tancada

- **Sistema de "M'afecta també":**
  - Usuaris poden marcar que també tenen el mateix problema
  - Comptador visible per prioritzar reparacions

- **Comentaris:**
  - Fil de conversa per cada incidència
  - Timestamp i autor de cada comentari
  - Notificacions a participants (futur)

- **Filtres i cerca:**
  - Per estat (obertes, resoltes, etc.)
  - Per prioritat
  - Per PC específic
  - Per usuari creador

#### Vista Global d'Incidències
Pàgina dedicada mostra TOTES les incidències del sistema:
- Llista ordenada per data
- Filtres múltiples
- Accés ràpid als detalls
- Estadístiques visuals

---

### 3. **Gestió d'Accessoris**

#### Tipus d'Accessoris Suportats
- **Cables:**
  - HDMI, VGA, DisplayPort, Mini DisplayPort
  - Ethernet CAT6
  - USB-C, USB-A
  - Audio Jack 3.5mm
  - Alimentació

- **Adaptadors:**
  - HDMI → VGA
  - USB-C → HDMI
  - USB → Ethernet

- **Conversors:**
  - VGA → HDMI

- **Carregadors:**
  - USB-C 65W

- **Accessori genèric:**
  - Qualsevol altre tipus no especificat

#### Gestió d'Accessoris
- **Creació massiva:**
  - Crear múltiples unitats del mateix accessori (quantitat)
  - Generació automàtica de números de sèrie seqüencials

- **Estats:**
  - 🟢 **Spare** - Disponible per assignar
  - 🔵 **Active** - Assignat a un PC
  - 🔴 **Broken** - Trencat/avariat

- **Plantilles predefinides:**
  - Selecció ràpida de cables/adaptadors comuns
  - Pre-ompliment automàtic de camps

- **Assignació a PCs:**
  - Selecció múltiple d'accessoris
  - Assignar/desassignar des del formulari del PC
  - Vista d'accessoris assignats per PC

- **Històric:**
  - Data d'assignació
  - Data de retirada
  - Motiu de canvi

---

### 4. **Actualitzacions (Upgrades)**

Sistema per registrar millores i canvis de components:

#### Tipus d'Actualitzacions
- RAM (augment de memòria)
- Emmagatzematge (nou disc dur/SSD)
- CPU (canvi de processador)
- GPU (targeta gràfica)
- Placa Base
- Font d'alimentació
- Refrigeració
- Altre (personalitzat)

#### Informació Registrada
- Tipus d'actualització
- Descripció detallada del canvi
- Data de realització
- Usuari que va fer l'actualització
- PC afectat

#### Visualització
- Cronologia d'actualitzacions per PC
- Filtres per tipus
- Historial complet al perfil del PC

---

### 5. **Sistema d'Autenticació i Rols**

#### Autenticació
- **Google OAuth** (integrat amb @inslaferreria.cat)
- Control d'accés per domini del centre
- Només usuaris convidats poden accedir

#### Rols d'Usuari

##### 👨‍🎓 **Student** (Estudiant)
- Visualitzar PCs i les seves especificacions
- Crear i comentar incidències
- Marcar "M'afecta també"
- **No pot:** Editar PCs, gestionar accessoris

##### 👨‍🏫 **Teacher** (Professor)
- Tot el que pot un estudiant, més:
- Crear/editar/eliminar PCs
- Gestionar accessoris
- Crear/editar actualitzacions
- Convidar nous usuaris amb rol Student o Intern
- Gestionar incidències (canviar estat)

##### 🔧 **Intern** (Becari)
- Tot el que pot un estudiant, més:
- Crear/editar PCs
- Gestionar accessoris
- Crear actualitzacions
- **No pot:** Convidar usuaris, eliminar PCs

##### 👑 **Admin** (Administrador)
- Accés total al sistema
- Gestió d'usuaris i rols
- Eliminar qualsevol registre
- Exportar totes les dades
- Accés a logs d'auditoria
- Netejar caché del sistema

---

### 6. **Analítiques i Informes**

#### Dashboard Principal
Targetes visuals amb:
- 📊 Total de PCs
- 🟢 PCs operatius (OK)
- 🟡 PCs en manteniment
- 🔴 PCs avariats
- 🔧 Incidències obertes
- 📦 Accessoris disponibles

#### Pàgina d'Analítiques (Admin/Teacher)
- **Gràfics de distribució:**
  - PCs per estat
  - PCs per marca/model
  - Incidències per prioritat
  - Components més freqüents

- **Històric de manteniments:**
  - Edicions de PCs per mes
  - Canvis de components per període
  - Activitat d'usuaris

- **Estadístiques d'ús:**
  - Accessoris més utilitzats
  - Ubicacions amb més equips
  - Proveïdors més freqüents

#### Generació d'Informes PDF
- **Informe individual de PC:**
  - Fitxa tècnica completa
  - Codi QR integrat
  - Historial d'incidències
  - Actualitzacions realitzades
  - Accessoris assignats

- **Informe global:**
  - Llistat de tots els PCs
  - Estadístiques generals
  - Filtrable per ubicació, estat, etc.

- **Exportació CSV:**
  - Totes les dades tabulars
  - Compatible amb Excel/Calc

---

### 7. **Historial Global d'Accions**

Sistema de logs per auditoria i seguiment:

#### Accions Registrades
- `PC_CREATE` - Creació de PC
- `PC_EDIT` - Edició de PC
- `PC_DELETE` - Eliminació de PC
- `ACCESSORY_ADD` - Afegir accessori
- `ACCESSORY_EDIT` - Editar accessori
- `ACCESSORY_DELETE` - Eliminar accessori
- `INCIDENT_CREATE` - Crear incidència
- `INCIDENT_UPDATE` - Actualitzar incidència
- `INCIDENT_RESOLVE` - Resoldre incidència
- `INCIDENT_DELETE` - Eliminar incidència
- `ASSIGNMENT` - Assignació d'accessori
- `QR_GENERATE` - Generar codi QR
- `QR_SCAN` - Escanejat de codi QR
- `upgrade` - Actualització de components
- `ROLE_CHANGE` - Canvi de rol d'usuari

#### Informació de cada Log
- Data i hora exacta
- Usuari que va fer l'acció
- Tipus d'acció
- PC afectat (si aplica)
- Detalls descriptius
- Etiqueta del PC

#### Filtres del Historial
- Per tipus d'acció
- Per usuari
- Per etiqueta de PC
- Per rang de dates
- Combinació de filtres múltiples

#### Visualització
- Taula paginada
- Ordenació per data (més recent primer)
- Icones distintives per tipus d'acció
- Detalls expandibles

---

### 8. **Sistema de Convidats (Invitations)**

Per controlar qui pot accedir al sistema:

#### Procés de Convidació
1. Admin/Teacher crea una invitació amb:
   - Email (@inslaferreria.cat)
   - Rol assignat (Student, Intern, Teacher)
   
2. El convidat:
   - Inicia sessió amb Google
   - Sistema verifica l'email convidat
   - Activa automàticament el compte amb el rol assignat

3. Gestió d'invitacions:
   - Llistat d'invitacions pendents
   - Eliminar invitacions
   - Veure invitacions activades

---

### 9. **Funcionalitats Addicionals**

#### Cerca Global
- Camp de cerca al header
- Cerca per:
  - Etiqueta de PC
  - Marca/model
  - Número de sèrie
  - Ubicació
  - Nom d'accessori

#### Temes Visual
- 🌙 Mode fosc
- ☀️ Mode clar
- Commutació instantània
- Preferència guardada per usuari

#### Escaneig de Codis QR
- Scanner integrat a l'aplicació
- Accés directe al PC escanejat
- Compatible amb càmera de mòbil/tablet
- Pàgina HTML independent per escanejar

#### Caché del Sistema
- Dades emmagatzemades localment (IndexedDB)
- Millora del rendiment
- Botó de neteja de caché (Admin)
- Actualització automàtica

#### Responsive Design
- Interfície adaptativa
- Optimitzat per:
  - 📱 Mòbil (320px - 768px)
  - 📱 Tablet (768px - 1024px)
  - 💻 Escriptori (>1024px)

#### Navegació
- Barra lateral collapsable
- Breadcrumbs per ubicació
- Botons "tornar enrere"
- Shortcuts de teclat (futur)

---

## 👥 Usuaris i Rols

### Matriu de Permisos

| Funcionalitat | Student | Intern | Teacher | Admin |
|--------------|---------|--------|---------|-------|
| **Visualitzar PCs** | ✅ | ✅ | ✅ | ✅ |
| **Crear PC** | ❌ | ✅ | ✅ | ✅ |
| **Editar PC** | ❌ | ✅ | ✅ | ✅ |
| **Eliminar PC** | ❌ | ❌ | ❌ | ✅ |
| **Crear Incidència** | ✅ | ✅ | ✅ | ✅ |
| **Editar Incidència pròpia** | ✅ | ✅ | ✅ | ✅ |
| **Editar Incidència altres** | ❌ | ❌ | ✅ | ✅ |
| **Eliminar Incidència** | ❌ | ❌ | ❌ | ✅ |
| **Gestionar Accessoris** | ❌ | ✅ | ✅ | ✅ |
| **Crear Actualitzacions** | ❌ | ✅ | ✅ | ✅ |
| **Convidar Usuaris** | ❌ | ❌ | ✅* | ✅ |
| **Canviar Rols** | ❌ | ❌ | ✅* | ✅ |
| **Veure Analítiques** | ❌ | ❌ | ✅ | ✅ |
| **Veure Historial Global** | ❌ | ❌ | ❌ | ✅ |
| **Exportar Dades** | ❌ | ❌ | ✅ | ✅ |
| **Netejar Caché** | ❌ | ❌ | ❌ | ✅ |
| **Eliminar Usuaris** | ❌ | ❌ | ❌ | ✅ |

_*Teacher només pot convidar Students/Interns i canviar rols d'aquests_

---

## 🔄 Flux de Treball

### Cas d'Ús 1: Nou PC al Centre

```
1. Professor rep un PC nou
   ↓
2. Inicia sessió al sistema
   ↓
3. Clica "Afegir PC"
   ↓
4. Omple el formulari:
   - Etiqueta: PC-LAB-01
   - Marca/Model: HP EliteDesk 800 G6
   - Ubicació: Aula d'Informàtica 1
   - Especificacions tècniques
   - Preu i proveïdor
   ↓
5. Guarda el PC
   ↓
6. Sistema genera automàticament:
   - Codi QR únic
   - Entrada al historial (PC_CREATE)
   ↓
7. Professor pot:
   - Imprimir fitxa PDF amb QR
   - Enganxar QR físic al PC
   - Assignar accessoris necessaris
```

### Cas d'Ús 2: Reportar Incidència

```
1. Estudiant detecta problema en un PC
   ↓
2. Escaneja el codi QR del PC
   ↓
3. Sistema obre fitxa del PC
   ↓
4. Clica "Nova Incidència"
   ↓
5. Omple formulari:
   - Títol: "Pantalla sense senyal"
   - Descripció detallada
   - Prioritat: Alta
   - (Opcional) Fotografia
   ↓
6. Envia la incidència
   ↓
7. Sistema:
   - Crea entrada d'incidència
   - Registra al historial
   - Marca PC com "Manteniment"
   ↓
8. Professor rep notificació (futur)
   ↓
9. Professor investiga i afegeix comentaris
   ↓
10. Un cop reparat, marca com "Resolta"
   ↓
11. PC torna a estat "OK"
```

### Cas d'Ús 3: Actualització de RAM

```
1. Tècnic decideix ampliar RAM d'un PC
   ↓
2. Accedeix a la fitxa del PC
   ↓
3. Va a pestanya "Actualitzacions"
   ↓
4. Clica "Afegir Actualització"
   ↓
5. Selecciona tipus: RAM
   ↓
6. Descriu: "Augment de memòria RAM 16→32"
   ↓
7. Guarda
   ↓
8. Sistema:
   - Registra l'actualització amb data
   - Crea entrada al historial (upgrade)
   - Mostra a cronologia del PC
   ↓
9. Tècnic pot editar specs del PC
   per reflectir nova RAM
```

### Cas d'Ús 4: Assignar Accessoris

```
1. Professor prepara PC per a aula
   ↓
2. Edita el PC
   ↓
3. A secció "Accessoris Assignats"
   ↓
4. Cerca i selecciona:
   ✅ Cable HDMI 1.8m
   ✅ Cable Ethernet CAT6
   ✅ Cable Alimentació
   ↓
5. Guarda
   ↓
6. Sistema:
   - Marca accessoris com "Active"
   - Associa a aquest PC
   - Registra assignació al historial
   ↓
7. Accessoris ara apareixen:
   - A fitxa del PC
   - Com a "no disponibles" a llista general
```

---

## 🛠️ Requisits Tècnics

### Tecnologies Utilitzades

#### Frontend
- **Framework:** React 18 + TypeScript
- **Build Tool:** Vite
- **Routing:** React Router v6
- **UI Library:** Material-UI v5
- **State Management:** React Query (TanStack Query)
- **Forms:** React Hook Form + Zod (validació)
- **Date Handling:** date-fns
- **PDF Generation:** pdfmake
- **QR Codes:** qrcode, html5-qrcode

#### Backend / Infraestructura
- **BaaS:** Firebase (Backend as a Service)
  - **Firestore:** Base de dades NoSQL
  - **Authentication:** Google OAuth
  - **Storage:** Emmagatzematge d'imatges i QRs
  - **Hosting:** Desplegament web
  - **Security Rules:** Control d'accés granular

#### Eines de Desenvolupament
- **Linter:** ESLint
- **Package Manager:** npm
- **Version Control:** Git
- **IDE:** VS Code

### Estructura de Dades (Firestore)

#### Col·leccions Principals

##### `pcs`
```typescript
{
  id: string;
  tag: string;                    // Etiqueta única
  brand_model: string;            // Marca i model
  serial_number?: string;
  location: string;               // Ubicació física
  status: 'ok' | 'maintenance' | 'down';
  specs: {
    cpu?: string;
    ram?: string;
    storage?: string;
    gpu?: string;
    os?: string;
  };
  purchaseYear?: number;
  price?: number;
  vendor?: string;
  notes?: string;
  qrPath?: string;                // URL del QR a Storage
  photoUrl?: string;              // Foto del PC
  createdAt: Timestamp;
  updatedAt: Timestamp;
  
  // Subcoleccions:
  // - incidents
  // - upgrades
}
```

##### `accessories`
```typescript
{
  id: string;
  name: string;
  type: 'cable' | 'adapter' | 'converter' | 'charger' | 'accessory_generic';
  status: 'spare' | 'active' | 'broken';
  specs?: Record<string, any>;   // Especificacions variables
  pcId?: string;                  // PC al qual està assignat
  serialNumber?: string;
  price?: number;
  vendor?: string;
  assignmentDate?: Timestamp;
  removalDate?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

##### `users`
```typescript
{
  id: string;                     // UID de Firebase Auth
  email: string;
  displayName?: string;
  photoURL?: string;
  role: 'student' | 'intern' | 'teacher' | 'admin';
  createdAt: Timestamp;
  updatedAt: Timestamp;
  lastLoginAt?: Timestamp;
}
```

##### `allowed_users`
```typescript
{
  id: string;
  email: string;
  role: 'student' | 'intern' | 'teacher' | 'admin';
  invitedBy: string;              // UID de qui va convidar
  linked_uid?: string;            // UID quan activa el compte
  createdAt: Timestamp;
}
```

##### `actions`
```typescript
{
  id: string;
  action: ActionType;             // PC_CREATE, INCIDENT_UPDATE, etc.
  userId: string;
  userEmail: string;
  userRole: string;
  details: string;                // Descripció de l'acció
  pcId?: string;
  pcTag?: string;
  timestamp: Timestamp;
}
```

##### Subcoleccions

###### `pcs/{pcId}/incidents`
```typescript
{
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  createdBy: string;              // UID
  photoUrl?: string;
  tags?: string[];
  meToo?: string[];               // UIDs d'usuaris que els afecta
  comments?: Array<{
    content: string;
    author: { uid: string; displayName?: string };
    createdAt: Timestamp;
  }>;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  resolvedAt?: Timestamp;
}
```

###### `pcs/{pcId}/upgrades`
```typescript
{
  id: string;
  type: 'RAM' | 'Emmagatzematge' | 'CPU' | 'GPU' | 'Placa Base' | 'Font d\'alimentació' | 'Refrigeració' | 'Altre';
  description: string;
  date: Timestamp;
  performedBy: string;            // Nom de qui ho va fer
  createdAt: Timestamp;
}
```

### Regles de Seguretat (Firestore)

Principals controls d'accés:
- Només usuaris autenticats poden llegir dades
- Students poden crear incidències, no editar PCs
- Interns poden crear/editar PCs i accessoris
- Teachers poden gestionar incidències i convidar Students/Interns
- Admins tenen accés total
- Validació de domini @inslaferreria.cat
- Les actions només poden ser creades (no editades/esborrades)

### Configuració de Firebase

#### Hosting
- **URL Producció:** https://laferreria-inventari.web.app
- **Rewrite rules:** SPA amb fallback a index.html
- **Cache headers:**
  - HTML: no-cache
  - Assets estàtics: cache 1 any

#### Storage
- **Carpetes:**
  - `/qr-codes/{pcId}.png` - Codis QR
  - `/pc-photos/{pcId}/{timestamp}.jpg` - Fotos de PCs
  - `/incident-photos/{incidentId}/{timestamp}.jpg` - Fotos d'incidències

---

## 📱 Funcionalitats Futures (Roadmap)

### Curt Termini
- [ ] Notificacions push per incidències
- [ ] Cercador avançat amb filtres combinats
- [ ] Mode offline amb sincronització
- [ ] Exportar a Excel amb formats

### Mitjà Termini
- [ ] App mòbil nativa (React Native)
- [ ] Sistema de reserves de PCs
- [ ] Calendari de manteniments programats
- [ ] Integració amb Google Calendar
- [ ] Dashboard personalitzable per usuari

### Llarg Termini
- [ ] IA per predicció de fallades
- [ ] Integració amb API de proveïdors
- [ ] Sistema de tickets amb assignacions
- [ ] Mòdul de facturació i pressupostos
- [ ] Multi-centre (diversos instituts)

---

## 📞 Suport i Documentació

### Documentació Tècnica
- **README.md** - Guia d'instal·lació i configuració
- **REQUISITOS_TECNICOS.md** - Detalls tècnics del projecte
- **MEJORAS_UI.md** - Millores planificades d'interfície
- **DOCUMENTACION_ANDROID.md** - Documentació d'app Android
- **SISTEMA_INCIDENCIAS_FOTOS.md** - Sistema de fotos d'incidències

### Contacte
- **Desenvolupador:** Gerard Alvear Porras
- **Email:** gerard.alpo17@gmail.com
- **Institució:** IES La Ferreria
- **Ubicació:** Catalunya

---

## 📄 Llicència i Ús

Aquest sistema ha estat desenvolupat específicament per a l'**IES La Ferreria**.

**Característiques del projecte:**
- ✅ Personalitzat per a l'entorn educatiu
- ✅ Interfície 100% en català
- ✅ Dades hostatjades a Firebase (seguretat i privacitat)
- ✅ Accés restringit a membres del centre (@inslaferreria.cat)
- ✅ Codi obert per a l'aprenentatge

---

**Última actualització:** 4 de novembre de 2025  
**Versió del document:** 1.0  
**Estat del projecte:** En producció (fase beta)
