# Lily 🌷

Lapsen hoidon arjen apuri vanhempainvapaalle. Puhelimeen asennettava web-sovellus (PWA), joka toimii myös ilman verkkoyhteyttä.

## Ominaisuudet (v1.0)

- **Tänään** – päivän rutiinit jaettuna vuorokauden rytmiin (🌅 aamu 05–10, ☀️ päivä 10–16, 🌆 ilta 16–21, 🌙 yö 21–05), edistymispalkki, kuittaus kellonajalla, selaus edellisiin ja tuleviin päiviin, erääntyvät muistettavat ja ostoslistan tilanne.
- **Rutiinit** – toistuvuus päivittäin, viikoittain (valitut viikonpäivät), kuukausittain (päivä kuukaudesta) tai joka N. päivä. Kellonaika valitsee vuorokaudenajan automaattisesti. Rutiinin voi laittaa tauolle.
- **Muistilista** – muut muistettavat asiat, eräpäivä, ⭐ tärkeä -merkintä, myöhässä olevat korostetaan.
- **Hankinnat ja ostokset** – kategoriat, määrät, usein tarvittavien pikalisäys, hankitut erikseen.
- **Asetukset** – teema (vaalea, tumma, laitteen mukaan, yötila) esikatselukuvin, automaattinen **yötila klo 22–06** (himmeä punainen, ei häikäise yösyötöillä), korostusväri, tekstikoko, lapsen nimi, varmuuskopion vienti ja tuonti.

Tiedot tallentuvat vain laitteelle (`localStorage`). Mitään ei lähetetä palvelimelle.

## Käyttö

### Puhelimessa (GitHub Pages)
1. Kerran: GitHubissa **Settings → Pages → Source: GitHub Actions**.
2. Avaa `https://petedepistole.github.io/lily/` puhelimen selaimessa.
3. iPhone: Jaa → *Lisää Koti-valikkoon*. Android/Chrome: valikko → *Asenna sovellus*.

Julkaisu on automaattinen: jokainen push `main`-haaraan julkaisee uuden version ([.github/workflows/pages.yml](.github/workflows/pages.yml)). Työnkulku vaihtaa samalla offline-välimuistin version, joten asennettu sovellus hakee päivityksen seuraavalla avauskerralla. Julkaisun tilan näkee repon **Actions**-välilehdeltä.

### Paikallisesti
```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```
Avaa http://localhost:8080.

## Rakenne

| Tiedosto | Sisältö |
|---|---|
| `index.html` | Sivun runko ja alapalkin navigaatio |
| `styles.css` | Ulkoasu, teemat (vaalea, tumma, yö) ja korostusvärit |
| `app.js` | Sovelluslogiikka: tila, näkymät, rutiinien ajoitus |
| `sw.js` | Service worker offline-käyttöön |
| `manifest.webmanifest`, `icons/` | Asennettavuus kotinäytölle: sovellusikoni ja logo |
| `serve.ps1` | Kevyt paikallinen kehityspalvelin |

Ei riippuvuuksia eikä build-vaihetta.

## Jatkokehitys

Suunnitelma ja versioiden sisällöt: [docs/kehityssuunnitelma.md](docs/kehityssuunnitelma.md).
