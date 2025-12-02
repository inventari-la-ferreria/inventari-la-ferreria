# Inventari INS La Ferreria

Sistema d'inventari web per a la gestió d'equips informàtics i dispositius del centre educatiu INS La Ferreria.

## 🚀 Característiques Principals

- **Gestió de PCs i Dispositius**: Control complet d'ordinadors, monitors, impressores, routers i altres equips
- **Sistema d'Incidències**: Seguiment de problemes i manteniment
- **Analítica i Informes**: Estadístiques i reports avançats
- **Control d'Accessoris**: Gestió de cables, carregadors, adaptadors i altres components
- **Sistema de Rols**: Permisos diferenciats per admin, operator i consultant
- **Escanejat de Codis QR**: Accés ràpid a la informació dels equips
- **🆕 Page Builder (Dissenyador de Seccions)**: Crea pàgines personalitzades sense programar

## 📖 Sistema de Page Builder

El **Page Builder** permet als administradors crear pàgines personalitzades dins de l'aplicació sense escriure codi. Les pàgines es dissenyen visualment amb blocs reutilitzables i apareixen automàticament al menú segons els permisos configurats.

### Accés Ràpid
- **Ubicació**: Menú lateral → Administració → Dissenyador de Seccions
- **Requisits**: Rol d'administrador
- **Documentació completa**: [PAGE_BUILDER_README.md](./PAGE_BUILDER_README.md)

### Tipus de Blocs Disponibles
- **Taules de Dades** (`DATA_TABLE`): Mostra dades de qualsevol entitat
- **Targetes KPI** (`KPI_CARD`): Comptadors i estadístiques
- **Text Enriquit** (`TEXT`): Text amb format Markdown bàsic
- **Botons d'Acció** (`ACTIONS`): Navegació i accions personalitzades
- **Filtres** (`FILTERS`): Controls de filtrat per a taules

### Exemple Ràpid
Pots crear una pàgina d'exemple executant:
```bash
node scripts/create_example_page.js
```

Això crearà una pàgina "Panell d'Informàtica" accessible a `/custom/panell-informatica`.

---

## Stack Tecnològic

Aquesta plantilla proporciona una configuració mínima per fer funcionar React a Vite amb HMR i algunes regles ESLint.

Actualment, hi ha dos plugins oficials disponibles:


## Compilador React

El compilador React no està habilitat en aquesta plantilla a causa del seu impacte en el rendiment de desenvolupament i construcció. Per afegir-lo, consulteu [aquesta documentació](https://react.dev/learn/react-compiler/installation).

## Ampliant la configuració d'ESLint

Si esteu desenvolupant una aplicació de producció, us recomanem actualitzar la configuració per habilitar regles de lint amb consciència de tipus:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## Integració Firebase (notes)

Configuració ràpida:

1. Copia `.env.local.example` a `.env.local` i omple les variables VITE_FIREBASE_*.
2. Instal·la dependències i executa el servidor de desenvolupament:

```powershell
npm install
npm run dev --prefix "d:\Insti\Proyecto\Proecto 1 web\inventory-web"
```

Debug helpers included:

Arxius afegits per la integració:

---

# Notes específiques del projecte "La Ferreria" (addicions recents)

Aquest repositori conté la versió utilitzada en producció del panell d'inventari per La Ferreria. Canvis recents rellevants:

- Accés per invitació: l'accés està controlat per la col·lecció Firestore `allowed_users`. Només els usuaris convidats per l'admin poden utilitzar l'app; els altres són redirigits a `/not-registered`.
- Les invitacions es marquen com a `consumed` quan el convidat inicia sessió; l'admin pot veure i eliminar invitacions.
- Hi ha una excepció per a l'administrador/desenvolupador `gerard.alpo17@gmail.com`. Per a producció es recomana moure aquesta excepció a una variable d'entorn.

## Com crear el repositori remot i pujar (push)

1. Crear el repositori remot a GitHub (web o `gh`).
2. A la teva màquina, des de `inventory-web`:

```bash
git branch -M main
git remote add origin https://github.com/<OWNER>/<REPO>.git
git push -u origin main
```

Si prefereixes que ho faci jo automàticament, instal·la i autentica la CLI `gh` a la teva màquina (no comparteixis tokens al xat). Amb `gh` puc executar `gh repo create` i pujar.

## Seguretat

No s'han inclòs arxius de credencials al repositori. `config/credentials/` i `service-account*.json` estan a `.gitignore`. Confirma que no hi ha secrets als commits abans de publicar en un remot públic.

---

Si vols, faig el push remot per tu: digues-me si ja tens `gh` instal·lat i autenticat o passa l'URL del repositori remot i l'afegeixo com a `origin` des d'aquí.

