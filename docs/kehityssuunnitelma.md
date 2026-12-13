# Lily – kehityssuunnitelma

Laadittu kyselyn vastausten pohjalta 13.12.2026.

## Linjaukset

| Aihe | Päätös |
|---|---|
| Alusta | PWA (web-sovellus) ensin, natiivisovellus myöhemmin (widgetit) |
| Julkaisutahti | Viikoittain, yksi kokonaisuus per versio |
| Käyttäjät | Vain yksi käyttäjä, ei jakamista |
| Lapset | Useampi lapsi: omat profiilit, rutiinit ja seurannat |
| Tallennus | Puhelimessa + automaattinen pilvivarmuuskopio |
| Ilmoitukset | Rutiinien kellonajat, erääntyvät asiat, illan yhteenveto, hiljaiset tunnit yöllä |
| Tunnelma | Nykyinen rauhallinen tyyli säilyy |
| Etusivu | Vuorokauden rytmi (aamu, päivä, ilta, yö) kuten nyt |
| Navigointi | Nykyinen alapalkki riittää, yhden käden käyttö on jonkin verran tärkeää |
| Kuvakkeet | Piirroskuvitukset logon tyyliin emojien tilalle |
| Syöttö- ja vaippaseuranta | Ei tehdä nyt, eikä niille rakenneta valmiutta. Lisätään vain pyydettäessä. |

## Versiot

| Versio | Sisältö | Huomiot |
|---|---|---|
| **v1.0** ✅ | Rutiinit (päivä, viikko, kuukausi, N päivän välein), vuorokauden rytmi, muistilista, ostokset, yötila, varmuuskopion vienti ja tuonti | Valmis |
| **v1.1** | **Muistutukset**: rutiinien kellonajat, muistilistan eräpäivät, illan yhteenveto, hiljaiset tunnit | Ajastetut ilmoitukset vaativat PWA:ssa pienen taustapalvelun (web push). iPhonessa toimii, kun Lily on lisätty Koti-valikkoon (iOS 16.4+). |
| **v1.2** | **Pilvivarmuuskopio**: automaattinen, salattu varmuuskopio | Käyttää samaa taustapalvelua kuin muistutukset. Ei vaadi jakamista eikä useaa käyttäjää. |
| **v1.3** | **Lapsiprofiilit**: useampi lapsi, lapsen vaihto yläpalkista | Tietorakenne kannattaa muuttaa ennen kuin seurantadataa kertyy paljon. |
| **v1.4** | **Unien seuranta + ajastin**: yhden napin ajastin, unirytmi päivänäkymässä | Ajastin toteutetaan yleisenä, jotta se sopii myöhemmin muuhunkin. |
| **v1.5** | **Terveys I**: neuvola-ajat (kysymykset etukäteen, muistiinpanot), rokotukset ja lääkitys | Neuvola-ajat näkyvät muistilistassa ja muistutuksissa. |
| **v1.6** | **Terveys II**: kasvukäyrä (paino, pituus, päänympärys), ruoat ja allergiat | Nykyinen rutiini ”Painon ja pituuden kirjaus” ohjaa kirjaamaan mittaukset. |
| **v1.7** | **Päiväkirja ja virstanpylväät**: päivän muistot, kuvat, ensimmäiset kerrat | Kuvat tallennetaan laitteelle ja varmuuskopioidaan pilveen. |
| **v1.8** | **Piirroskuvitukset**: emojit vaihdetaan logon tyylisiin kuvituksiin | Voidaan tehdä myös vähitellen aiempien versioiden ohessa. |
| **v2.0** | **Natiivisovellus + kotinäytön widget**: seuraava rutiini kotinäytölle, luotettavammat ilmoitukset | Valitaan iOS/Android tai yhteinen koodipohja tarpeen mukaan. |

## Ei suunnitelmassa nyt

- Syöttöjen seuranta ja vaippakirjanpito (lisätään pyydettäessä)
- Jaettu käyttö, käyttöoikeudet ja ohjeet hoitajalle (yksi käyttäjä)
- Vanhempainvapaan kalenteri ja oma jaksaminen
- Hankintojen budjetti, vaatekoot, puhekirjaus

## Avoimet kysymykset

- Taustapalvelun valinta muistutuksille ja varmuuskopiolle (esim. Cloudflare Workers tai Supabase): kustannus käytännössä 0 €, mutta vaatii tilin.
- Piirroskuvitusten tuottaminen: sama tyyli kuin logossa, noin 15–20 kuvaa (vuorokaudenajat, osiot, tyhjät tilat).
