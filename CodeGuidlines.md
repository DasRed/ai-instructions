# Code Guidlines

- code und kommentar sind in englisch
- dokumentation ist immer in englisch

## Format
Es müssen die Formatierungsrichtlinien in ./intellij-code-styles.xml eingehalten werden

Kurzfassung für Agenten, die den IntelliJ-Formatter nicht ausführen können:
- 4 Leerzeichen Einrückung, keine Tabs
- einfache Anführungszeichen, Template-Literals sind erlaubt
- Semikolon immer
- Trailing Comma bei mehrzeiligen Objekten, Arrays und Parameterlisten
- `else`, `catch` und `finally` stehen auf einer neuen Zeile nach der schließenden `}`
- `if`, `for`, `while` immer mit geschweiften Klammern
- keine Leerzeichen innerhalb geschweifter Klammern: `import {DateTime} from 'luxon';`, `{url, token}`, `{error: 'Unauthorized.'}`
- aufeinanderfolgende Zuweisungen werden am `=` ausgerichtet
- Werte in mehrzeiligen Objekt-Literalen und Enums werden nach dem `:` bzw. `=` ausgerichtet (gilt nicht für Properties in Interfaces und Typen)
- verkettete Methodenaufrufe werden untereinander am `.` ausgerichtet
- keine feste maximale Zeilenlänge, Methodensignaturen bleiben auf einer Zeile
- es bedarf keiner `.editorconfig`, da ich intellij nutze und die Formattierungen eh von dort kommen

```typescript
export default class FileHandler {
    private disk: Disk;
    private mimeTypeDetector: MimeTypeDetector;

    constructor(disk: Disk, mimeTypeDetector: MimeTypeDetector) {
        this.disk             = disk;
        this.mimeTypeDetector = mimeTypeDetector;
    }

    async delete(key: string): Promise<boolean> {
        try {
            await this.disk.delete(FileHandler.getPath(key));
        }
        catch {
            return false;
        }

        return true;
    }
}
```

## TypeScript & JavaScript
- es wird nur ESM verwendet
- es darf nur ein export pro Datei genutzt werden
- es darf nur default Exports verwendet werden
- der Name des Default-Exports entspricht exakt dem Dateinamen (`APIClient.ts` → `export default class APIClient`)
- es wird nur TypeScript verwendet, keine `.js`-Dateien in `src/` und `test/`; `.tsx` nur, wenn die Datei JSX enthält
- eine Klasse pro Datei, maximal 500 Zeilen pro Datei
- Interfaces: `export default interface XyzInterface {}`
- Enums und Typ-Aliase werden erst deklariert und danach exportiert:
  ```typescript
  enum TelematicServiceProviderEnum {
      DIGITAL_MATTER_DEVICE = 'Digital Matter Device',
  }

  export default TelematicServiceProviderEnum;
  ```
- Hilfs-Interfaces, die nur innerhalb einer Datei gebraucht werden (z. B. Options eines Konstruktors), dürfen nicht exportiert in derselben Datei stehen
- Properties in Interfaces werden alphabetisch sortiert
- es soll kein "#" oder "_" verwendet werden, um private properties oder functions zu definieren. In typescript kann dafür public oder protected genutzt werden
- es darf in typescript kein "private" genutzt werden
- jede Funktion und Methode hat einen expliziten Rückgabetyp
- `strict` ist aktiv; kein `any`, stattdessen `unknown` und ein gezielter Cast
- `@ts-expect-error` nur mit kurzer Begründung; `@ts-ignore` und `@ts-nocheck` sind verboten
- es sollen nicht die Methoden von Promises then, catch, finally genutzt werden, sondern entsprechende try/catch/finally Blöcke

### Imports
- Imports aus `src/` immer über den Alias `@/` (`@/service/FileHandler`), keine relativen Pfade wie `../../`
- Imports ohne Dateiendung, Index-Dateien explizit (`@/route/index`)
- alle Imports alphabetisch nach Modulpfad sortiert (Groß-/Kleinschreibung ignorieren), externe Pakete, `node:`-Module und lokale Pfade nicht gruppieren
- keine Leerzeilen zwischen den Imports, genau eine Leerzeile nach dem letzten Import
- Node-Built-ins immer mit `node:`-Präfix (`node:path`, `node:stream`)

### Benennung
- Klassen, Interfaces, Enums und Typen: PascalCase
- Interfaces enden auf `Interface`, Enums auf `Enum`, Typ-Aliase auf `Type`
- Enum-Member in UPPER_SNAKE_CASE und immer mit String-Wert
- Konstanten auf Modulebene in UPPER_SNAKE_CASE (`DATE_FIELDS`)
- Variablen, Funktionen, Methoden und Properties in camelCase
- Abkürzungen komplett groß: `API`, `CDN`, `HTTP`, `JWT`, `UUID`, `GPS`, `ISO` (`APIV2Client`, `JWTAuthHandler`, `generateUUIDRouteParameter`)
- Namen werden vom Allgemeinen zum Speziellen gebildet: `APIExceptionAccessDenied`, `APIBookingSmallModelInterface`, `RepositoryDeviceCreateInterface`
- in SDKs bekommt jede Datei ein Paket-Präfix (`API…`), weil alles flach über einen gemeinsamen Index exportiert wird
- Options-Objekte: `<Klasse>ConstructorOptionInterface` bzw. `<Klasse>OptionInterface`
- Generics: `T` oder sprechend mit `T`-Präfix (`TModel`, `TSortFieldNames`)
- Methoden für Datenzugriff: `create`, `get`, `find`, `update`, `delete`, `createOrUpdate`, `getByXAndY`; Listen im Plural (`getDevices`)

### Klassenaufbau
- Reihenfolge: Felder (alphabetisch) → Getter/Setter (alphabetisch) → Konstruktor → Methoden (alphabetisch); Sichtbarkeit und `static` ändern die Reihenfolge nicht
- Felder werden explizit deklariert und im Konstruktor zugewiesen, keine Constructor Parameter Properties
- übergebene Abhängigkeiten sind `readonly`
- `protected` ist der Standard für interne Member, damit Klassen erweiterbar bleiben; `private` nur bei bewusster Kapselung; keine `#private`-Felder
- ab mehr als drei Parametern ein Options-Objekt mit Interface und Destructuring inklusive Default-Werten in der Signatur
- Setter- und Konfigurationsmethoden geben `this` zurück (Rückgabetyp `this`)
- gemeinsames Verhalten über `abstract` Basisklassen mit `protected abstract` Hook-Methoden (z. B. `AuthHandler.validate`, `Provider.handleData`)
- zustandslose Helfer als Klasse mit `static`-Methoden (z. B. `DateConverter`)

```typescript
interface DateFormatterConstructorOptionsInterface {
    formatDate?: string;
    locale?: string;
    timeZone?: string;
}

export default class DateFormatter {
    protected readonly formatDate: string;

    constructor({locale = 'de-DE', timeZone = 'Europe/Berlin', formatDate = 'dd.LL.yyyy'}: DateFormatterConstructorOptionsInterface = {}) {
        Settings.defaultLocale = locale;
        Settings.defaultZone   = timeZone;

        this.formatDate = formatDate;
    }

    asDate(date: DateInputType): string | null {
        return DateConverter.toDateTime(date)?.toFormat(this.formatDate) ?? null;
    }
}
```

### Kontrollfluss und Ausdrücke
- Guard Clauses und frühe Returns statt Verschachtelung
- explizite Vergleiche statt Truthiness: `=== false` statt `!`, `=== null`, `=== undefined`
- für „null oder undefined“ ist `== null` bzw. `!= null` erlaubt, sonst immer `===`/`!==`
- `??` und `?.` für Defaults und optionale Zugriffe
- keine verschachtelten Ternaries, kein `return await`
- `const` bevorzugen, `let` nur bei Neuzuweisung, nie `var`
- Leerzeile zwischen logischen Blöcken und vor einem `return`, dem mehrere Anweisungen vorausgehen
- Plattform-APIs vor Libraries: `fetch`, `structuredClone`, `crypto.randomUUID()`
- `catch {` ohne Variable, wenn der Fehler nicht gebraucht wird
- Operationen, die einen Boolean liefern und fehlschlagen dürfen (`delete`, `restore`), fangen den Fehler ab und geben `false` zurück

### Fehlerbehandlung
- jedes Paket hat eine eigene Exception-Basisklasse (`<Präfix>Exception extends Error`), spezielle Exceptions erben davon
- Exceptions tragen ihren Kontext als `public readonly` Properties (`response`, `error`, `data`)
- Fehlercodes der API werden über `public static readonly identifier` einer Exception-Klasse zugeordnet und über eine Factory erzeugt
- eigene Exceptions werden unverändert weitergeworfen; fremde `Error` werden in `…ExceptionUnknownError` gewrappt, alles andere in `…ExceptionUnknown`
- Fehlermeldungen aus `unknown`: `error instanceof Error ? error.message : String(error)`

### Kommentare
- sparsam, der Code soll selbsterklärend sein
- nur für Nicht-Offensichtliches: Abweichungen von externer Doku, Einheiten-Umrechnungen, Begründungen (`// from cm/s in km/h`)
- JSDoc nur für `@deprecated` (mit Hinweis auf den Ersatz) und für erklärungsbedürftige Properties in Interfaces

### Datum und Zeit
- `luxon` für Datumslogik
- APIs liefern ISO-Strings in UTC, SDK-Modelle verwenden `Date`; die Umwandlung passiert im Converter bzw. Client
- Standardwerte: Locale `de-DE`, Zeitzone `Europe/Berlin`

## Node-Projekte

### Basis-Konfiguration
- `package.json`: `"type": "module"`, `engines` auf die aktuelle Node- und npm-Version (derzeit `node >=26.12.1`, `npm >=11.20.0`)
- npm-Pakete heißen `@dasred/*` und werden per Workflow `node-npm.yml` aus `DasRed/github-workflows` auf npmjs.com (public, Trusted Publishing) und in GitHub Packages veröffentlicht; kein `publishConfig` im Paket
- `tsconfig.json`: `target` ES2024, `module` ESNext, `moduleResolution` Bundler, `strict`, `outDir` dist, `skipLibCheck`, `lib` dom/dom.iterable/esnext; `include` nur `src/**/*.ts`, `test`, `dist`, `coverage` und `vitest.config.ts` ausgeschlossen; Path-Alias `@/*` → `./src/*`
- SDK: `exports` mit `import`/`require`, `files: ["dist/*"]`
- Tests mit `vitest`, Testdateien unter `./test/` mit derselben Struktur wie `src/`, `environment` `node` (Browser-SDKs `jsdom`), `watch: false`, Coverage über `@vitest/coverage-v8`
- es soll das `assert` module von node verwendet werden für die vergleiche und nicht `expect` von vitest

### Scripts
Die Script-Namen sind in allen Projekten gleich:

| Script             | Zweck                                                         |
|--------------------|---------------------------------------------------------------|
| `build`            | Build ausführen                                               |
| `test`             | `vitest run`                                                  |
| `coverage`         | `vitest run --coverage`, JUnit nach `coverage/reports/unittest.xml` |
| `start`            | Service: `node ./dist/index.js` (ggf. vorher Migrationen)     |
| `dev`              | Service: `tsx watch ./src/index.ts`                           |
| `preview`          | Service: `node --watch-path=./dist ./dist/index.js`           |

### Abhängigkeiten
- so wenige wie möglich, Plattform-APIs vor zusätzlichen Paketen
- Services: `fastify` (+ `@fastify/cors`, `@fastify/multipart`), `postgres` (postgres.js), `dbmate`, `dotenv`, `jsonwebtoken`, `luxon`
- SDKs: nur zwingend benötigte Runtime-Abhängigkeiten (z. B. `qs`, `luxon`, `jwt-decode`); Framework-Typen als `peerDependencies`
- Versionen mit `^`, `package-lock.json` wird committet

### Release
- Commits nach Conventional Commits (`feat:`, `fix:`, `chore:`)
- Releases ausschließlich über semantic-release (Changelog, GitHub-Release, Backmerge `main` → `develop`)
- semantic-release läuft in den Workflows aus `DasRed/github-workflows` (Action `semantic-release`): npm-Pakete per `node-npm.yml` (danach Publish auf npmjs.com und in GitHub Packages), Services per `node-docker.yml` (danach Docker-Image); im Projekt keine semantic-release-Abhängigkeiten, kein Schlüssel `release`, keine Release-Scripts
- Besonderheiten über Inputs statt Konfiguration: `release-docs: true` (Webseiten, die Doku anzeigen), `changelog: false`; eine `server.json` (MCP-Server) wird automatisch mitversioniert
- Branches: `develop` → `staging` → `main`, Feature-Branches als `feat/…`
- Branches: `develop`, `staging` nicht automatisch anlegen. Diese werden nur genutzt, wenn sie bereits vorhanden sind.

### Build

#### NodeJS Services (z.B. APIs)
- der build soll ohne sourcemap sein
- für nodejs services (nicht nextjs anwendungen) soll alles mit tsdown gebundelt werden, so das kein npm install im docker image notwendig ist
- im docker image ist kein `npm i` oder `npm ci` notwendig
- alle dependencies sind immer devDependencies
- die anwendung wird immer mit `npm start` gestartet
- npm start ist dann `node ./dist/index.js`
- gebaut wird immer nach `./dist`
- npm run build ist dann `tsc --noEmit && tsdown`
- es wird kein user definiert, damit ist auch kein chown notwendig
- es wird im dockerfile kein `expose` definiert

Beispiel Docker Image Definition
```dockerfile
FROM node:26-alpine

ENV NODE_ENV=production
ENV SERVER_HOST=0.0.0.0
ENV SERVER_PORT=40121

WORKDIR /var/www

# dist/index.js is one bundle with every dependency, package.json only provides the version
COPY ./package.json /var/www/package.json
COPY ./dist /var/www/dist

RUN mkdir -p /var/www/data

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:' + process.env.COLOR_PONG_API_SERVER_PORT + '/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["npm", "start"]
```

### nextjs Anwendungen
- der build soll immer ein `standalone` sein und in der next config entsprechend eingetragen sein als `output: 'standalone',`
- es wird `next build` verwendet
- im docker image ist kein `npm i` oder `npm ci` notwendig
- es wird kein user definiert, damit ist auch kein chown notwendig
- es wird im dockerfile kein `expose` definiert
- die Anwendung kennt ihre eigene Domain nicht: keine Umgebungsvariable und kein Default für die eigene Origin (kein `SITE_URL`, `BASE_URL`, `PUBLIC_URL` …). Absolute URLs (Redirects, `metadataBase`, Canonical, hreflang, Open Graph, JSON-LD, `sitemap.xml`, `robots.txt`) kommen aus der Anfrage: `X-Forwarded-Host` bzw. `Host` und `X-Forwarded-Proto`, jeweils der erste Wert einer Liste (`RequestOrigin.fromHeaders()` im Proxy, `getRequestOrigin()` über `headers()` in Server Components und Metadaten-Routen; Vorlage `color-pong-website`)
- Redirects nie relativ zu `request.url` oder `request.nextUrl` bauen (hinter dem Reverse Proxy steht dort die interne Adresse wie `0.0.0.0:<port>`), sondern zur Origin der Anfrage
- Weiterleitungen zwischen Domains (ohne www → www, weitere TLDs) macht der Reverse Proxy (NPM) mit 301 und Pfad, nie die Anwendung
- Umgebungsvariablen für URLs nur für andere Dienste (z. B. `<PREFIX>_APP_URL`, `<PREFIX>_API_URL`)
- Seiten und Routen mit absoluten URLs laufen dynamisch (`export const dynamic = 'force-dynamic'`), weil die Origin je Anfrage verschieden sein kann
- Werte, die sich je Instanz unterscheiden (z. B. `X-Robots-Tag` je nach `SITE_INDEXABLE`), werden zur Laufzeit gesetzt (`proxy.ts`), nicht in `next.config.ts`, deren `headers()` beim Build feststehen

Beispiel Docker Image Definition
```dockerfile
FROM node:26-alpine

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=40200

WORKDIR /var/www

# the traced server of `next build` incl. static assets, public, content and assets (standalone-paths in the CI);
# package.json separately, because the release bumps the version after the build
COPY ./.next/standalone /var/www
COPY ./package.json /var/www/package.json

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD wget --no-verbose --tries=1 --spider "http://127.0.0.1:${PORT}/api/health" || exit 1

CMD ["node", "server.js"]
```

## Services (Fastify)

### Ordnerstruktur
```
src/
    index.ts      bootstrap: plugins, hooks, routes, listen (top-level await)
    config.ts     typed configuration from env
    env.ts        env<T>(name, defaultValue) helper
    enum/
    lib/          singleton instances (app, sql, repository/repositoryDevice, ...)
    route/        one route per file, index.ts per folder
    service/      classes (handlers, repositories, providers, ...)
db/
    migrations/   dbmate migrations
```
- Klassen in `service/` kennen keine Konfiguration; die Instanzen werden in `lib/` mit der Konfiguration erzeugt und als Singleton exportiert
- Dateien in `lib/` heißen wie die exportierte Instanz in camelCase (`lib/repository/repositoryDevice.ts` → `repositoryDevice`)

### Konfiguration
- `config.ts` exportiert ein über `ConfigInterface` typisiertes Objekt, gruppiert nach Bereichen (`server`, `auth`, `cors`, `database`, …)
- Werte ausschließlich über `env<T>('PREFIX_NAME', defaultValue)`; ohne Default ist die Variable Pflicht und der Prozess beendet sich mit einer Fehlermeldung
- Umgebungsvariablen in UPPER_SNAKE_CASE mit Service-Präfix (`<SERVICE>_…`, z. B. `<SERVICE>_SERVER_PORT`)
- jede Variable wird in `.env.example` dokumentiert: Beschreibung, `optional, default=…` bzw. `required`, auskommentierter Beispielwert; `.env` ist in `.gitignore`

### Routen
- API URLs sind versioniert (`/api/v1/…`), UUID-Parameter mit Regex-Constraint

### Datenbank
- SQL-Keywords groß, Tabellen und Spalten in snake_case, Rückgabespalten mit `AS "camelCase"` aliasen
- Migrationen mit dbmate unter `db/migrations/<timestamp>_<name>.sql` mit `-- migrate:up` / `-- migrate:down`
- Tabellen im Singular in snake_case, `id uuid DEFAULT gen_random_uuid()`, `created_at` / `updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL`
- Constraints benennen: `pk_<table>`, `fk_<table>_<referenced>`, `uq_<table>_<columns>`; Spaltendefinitionen ausrichten

## SDKs (API-Clients)
- eine Client-Klasse `<Präfix>APIClient`; der Konstruktor bekommt `url` (Trailing Slash wird entfernt), Token und ggf. `clientId`
- HTTP über natives `fetch` in einer `protected async fetch<T>(method, url, body?)`-Methode mit `cache: 'no-cache'` und `authorization: Bearer …`; `content-type: application/json` nur mit Body
- HTTP-Methoden als Enum (`<Präfix>HTTPMethod`)
- die Antwort-Hülle `{data}` wird im Client entpackt (`…ModelAPIStructureInterface<T>`)
- eine öffentliche Methode pro Endpoint (`createDevice`, `getDevices`, `deleteDevice`, …); Pfadparameter mit `encodeURIComponent`, Query-Strings über `qs`
- Datumsfelder werden im SDK in `Date` umgewandelt, Werte werden normalisiert (z. B. Prozent / 100)
- Modelle als Interfaces unter `Model/` bzw. `model/<bereich>/`, Exceptions unter `Exception/` bzw. `exception/`, Enums unter `enum/`; innerhalb eines Repositories einheitlich bleiben
- Modell-Varianten werden im Namen unterschieden: `Small`, `Find`, `Create`, `Update` (`APIBookingSmallModelInterface`)

## Übersetzungen (i18n)

### Struktur
```
src/
    translation/
        index.ts          export default {de};
        de/
            index.ts      collects all namespaces of the language
            base.ts       shared texts (actions, fields, pagination, ...)
            error.ts      error messages, e.g. API error codes
            apiToken.ts   one namespace per feature
            setting.ts
```

### Definition
- je Sprache ein Ordner (`translation/de/`), darin je fachlichem Bereich eine Datei; Dateiname = Namespace = Key im Sprach-Index, in camelCase
- jede Datei exportiert ihr Objekt-Literal direkt als Default-Export mit `as const`; die Regel „Exportname = Dateiname“ gilt hier nicht
- der Sprach-Index importiert alle Namespaces alphabetisch und exportiert sie als Objekt mit `as const`; `translation/index.ts` exportiert die Sprachen mit dem Sprachcode als Key (`{de}`)
- Englisch ist die Referenzsprache: der Typ aller gültigen Keys wird aus `en` abgeleitet, weitere Sprachen haben exakt dieselbe Struktur
- Keys sind englisch und sind der Text 
- die Dateien sind eindimensional: ein flaches Objekt ohne Verschachtelung, zusammengehörige Keys werden nur durch Leerzeilen gruppiert
- Enum-Werte werden über berechnete Keys abgebildet: `[APITokenStatusEnum.ACTIVE]: 'Aktiv'`
- Keys enthalten keinen `.` (next-intl nutzt den Punkt für Verschachtelung und wirft sonst `INVALID_KEY`), Sätze als Key daher ohne Schlusspunkt
- Platzhalter in ICU-Syntax mit `{name}`, Variablennamen in camelCase (`{fileName}`, `{count}`); Plural über `{count, plural, one {…} other {# …}}`
- Zeilenumbrüche mit `\n`, Absätze mit `\n\n`

```typescript
// translation/de/apiToken.ts
import APITokenStatusEnum from '@/enum/APITokenStatusEnum';

export default {
    'API Tokens': 'API Tokens',
    'Name':       'Name',
    'never':      'nie',

    'Delete':                                 'Löschen',
    'Delete API token':                       'API Token löschen',
    'The API token was deleted successfully': 'Der API Token wurde erfolgreich gelöscht.',
    'The API token could not be deleted':     'Der API Token konnte nicht gelöscht werden.',

    'Create API token':     'API Token erstellen',
    '{days} days ({date})': '{days} Tage ({date})',

    [APITokenStatusEnum.ACTIVE]:  'Aktiv',
    [APITokenStatusEnum.EXPIRED]: 'Abgelaufen',
} as const;
```

### Verwendung (Next.js)
- übersetzt wird mit `next-intl`: in Komponenten `const t = useTranslations('apiToken');`, in async Server-Code `const t = await getTranslations('apiToken');`
- der Namespace ist der Name der Übersetzungsdatei, der Key der englische Text: `t('Delete API token')`, `t('{days} days ({date})', {days, date})`
- die Messages einer Sprache werden in `getRequestConfig` aus `translation/<locale>/index.ts` geladen
- die Keys werden über `AppConfig` mit den Messages der Referenzsprache (`en`) typisiert, unbekannte Keys sind ein Compile-Fehler
- dynamische Keys (z. B. Fehlercodes einer API) vorher mit `t.has(key)` prüfen und sonst einen allgemeinen Text verwenden
- die next.js option `agentRules` und `experimental.agentUpgrade` sollen `false` sein

## README
- auf Englisch, Aufbau: Titel, Requirements, Installation bzw. Local development, Nutzung (Quick Start bzw. Routes mit Beispielen), Environment variables, Docker
