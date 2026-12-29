# Ryhmäkeskustelu

Suomenkielinen keskustelusovellus ryhmille. React/Vite-käyttöliittymä käyttää Expressin JSON REST -rajapintaa, joka tallentaa tiedot PostgreSQL:ään `pg`-kirjastolla. Käyttäjän salasana tallennetaan bcrypt-tiivisteenä; tunnistautuminen käyttää seitsemän päivän JWT-istuntoa `HttpOnly`, `SameSite=Strict` -evästeessä.

## Rakenne

```text
backend/
  db/init.sql                 PostgreSQL-taulut, rajoitteet ja indeksit
  src/config/db.js            PostgreSQL-yhteyspooli
  src/data/                   Parametrisoidut kyselyt ja tietokantatransaktiot
  src/controllers/            Reittien liiketoimintalogiikka ja validointi
  src/middleware/             Istunto-, CSRF-origin-, syöte- ja virhekäsittely
  src/routes/                 REST-reitit
  test/                       API- ja käyttöoikeustestit
frontend/
  src/App.jsx                 Näkymät ja sovelluksen reititys
  src/api.js                  Tunnistetiedot sisältävä REST-asiakas
  src/styles.css              Responsiivinen käyttöliittymä
```

## Tietokanta ja käyttöoikeudet

`users`, `groups`, `group_members`, `join_requests`, `discussions` ja `comments` käyttävät viiteavaimia ja aikaleimoja. Avoimille liittymispyynnöille on osittainen yksilöllisyysindeksi, joten ryhmään voi olla vain yksi samanaikainen avoin pyyntö käyttäjää kohden. Pyyntöjen hyväksyminen lisää jäsenen ja muuttaa pyynnön tilan samassa tietokantatransaktiossa.

Kaikki ryhmä- ja keskustelureitit vaativat kirjautumisen. Keskustelut ja kommentit vaativat ryhmän hyväksytyn jäsenyyden; liittymispyyntöjen käsittely ja keskustelunavauksen poistaminen vaativat ryhmän perustajan oikeudet. Käyttäjä voi poistaa omat kommenttinsa, ja perustaja voi poistaa ryhmänsä kommentit.

Keskeiset rajapinnat (virhevastaukset ja tavalliset vastaukset JSON-muodossa; onnistunut uloskirjautuminen ja poistot palauttavat `204`):

| Metodi | Polku | Käyttöoikeus |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Julkinen |
| GET | `/api/auth/me` | Kirjautunut |
| GET, POST | `/api/groups` | Kirjautunut |
| GET | `/api/groups/mine`, `/api/groups/:groupId` | Kirjautunut |
| POST | `/api/groups/:groupId/requests` | Kirjautunut |
| GET, PATCH | `/api/groups/:groupId/requests[/:requestId]` | Perustaja |
| GET, POST | `/api/groups/:groupId/discussions` | Hyväksytty jäsen |
| GET, DELETE | `/api/discussions/:discussionId` | Jäsen / perustaja (poisto vain perustaja) |
| GET, POST | `/api/discussions/:discussionId/comments` | Hyväksytty jäsen |
| DELETE | `/api/discussions/comments/:commentId` | Kommentin kirjoittaja tai perustaja |

## Käynnistys Dockerilla

1. Kopioi `.env.example` projektin juureen `.env`-tiedostoksi ja vaihda ainakin tietokannan salasana sekä satunnainen, vähintään 32 merkin `JWT_SECRET`.

   PowerShell:

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

   Compose käyttää juuren `.env`-tiedostoa tietokannan asetuksiin ja välittää sen backend-kontille. Tiedostoa ei kopioida Docker-kuvaan; `backend/.env`-tiedostoa ei tarvita.

2. Käynnistä palvelut projektin juuressa:

   ```sh
   docker compose up --build
   ```

3. Avaa [http://localhost:5173](http://localhost:5173). Rajapinnan terveystarkistus on [http://localhost:3000/api/health](http://localhost:3000/api/health).

Tietokannan alustusskripti suoritetaan automaattisesti ensimmäisellä käynnistyksellä, kun PostgreSQL:n `postgres_data`-volyymi luodaan. Jo olemassa olevaan tietokantaan skeema asennetaan ajamalla `backend/db/init.sql` kyseistä tietokantaa vasten. Tuotantokäytössä aseta `NODE_ENV=production`, käytä HTTPS:ää, vahvaa ulkoista `JWT_SECRET`-salaisuutta ja rajaa `FRONTEND_ORIGIN` täsmällisesti.

## Paikallinen kehitys ilman Dockeria

Käynnistä PostgreSQL ja luo skeema komennolla `psql $env:DATABASE_URL -f backend\db\init.sql`. Backend lukee asetukset `backend/.env`- tai projektin juuren `.env`-tiedostosta. Aseta joko `DATABASE_URL` tai PostgreSQL:n `POSTGRES_USER`, `POSTGRES_PASSWORD` ja `POSTGRES_DB` sekä vähintään 32 merkin `JWT_SECRET`. Windows PowerShellissä komennot voi ajaa näin:

```powershell
$env:DATABASE_URL = "postgres://käyttäjä:salasana@localhost:5432/groupchat"
$env:JWT_SECRET = "vaihda-tämä-satunnaiseen-vähintään-32-merkkiseen-salaisuuteen"
$env:FRONTEND_ORIGIN = "http://localhost:5173"
Set-Location backend
npm.cmd install
npm.cmd run dev
```

Avaa toinen terminaali:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run dev
```

Viten kehityspalvelin välittää `/api`-pyynnöt osoitteeseen `http://localhost:3000`. Osoitteen voi vaihtaa `VITE_API_PROXY`-ympäristömuuttujalla.

## Testit

Backendin automaattitestit käyttävät asetettua `DATABASE_URL`-tietokantaa (tai `PGHOST`/`PGUSER`/`PGPASSWORD`-asetuksia) sekä `JWT_SECRET`-muuttujaa. Ne lisäävät uniikilla etuliitteellä omat koetietueensa ja poistavat ryhmänsä ajon jälkeen. Ilman tietokantayhteyttä tietokantaintegraatiotestit ohitetaan; tietokannasta riippumattomat API-testit ajetaan silti.

```powershell
Set-Location backend
$env:DATABASE_URL = "postgres://käyttäjä:salasana@localhost:5432/groupchat"
$env:JWT_SECRET = "vaihda-tämä-satunnaiseen-vähintään-32-merkkiseen-salaisuuteen"
npm.cmd install
npm.cmd test
```

Frontendin tuotantokäännös:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run build
```
