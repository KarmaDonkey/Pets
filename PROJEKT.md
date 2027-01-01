# Pets: projektbeskrivning

Läs det här först i en ny chatt om Pets. Gemensamma regler för alla projekt finns i
`KarmaDonkey/projekt-nav` (`konventioner/gemensamt.md`, `konventioner/familjeappar.md`,
`monster/onedrive.md`), och det här projektet följer dem. Förebilder: `KarmaDonkey/Abroad`
(samla information, OneDrive, Claude-nyckeln) och `KarmaDonkey/Ledger` (loggning,
inbjudningskoden).

## Status (2027-01-01)

**v1.0 är live**, och inloggning och delning fungerar på riktiga telefoner. **v1.1 är byggd**
(vikt, viktplan, foderlogg). Nästa steg är v1.2 (lägg till från papper eller skärmbild).
**Bygg inget nytt steg förrän användaren har sagt ja**, och fråga innan du publicerar till `main`.

Repot är publikt. Djurens journal, ordinationer, försäkringsnummer, chipnummer, telefonnummer och
familjens restider skrivs aldrig här, bara i appen.

## Filer

- `index.html`: gränssnittet. Fälten på djurkortet och kontakterna står i `ANIMAL` och `CONTACT`.
- `core.js`: datamodell, sammanslagning och inbjudningslänkar, utan DOM och nät. Varje fält har
  en egen stämpel `[tid, vem]`. Fält och posttyper som versionen inte känner till bevaras.
- `weight.js`: vägningar, takt, fodermängder, foderlogg och vad som ska påminnas om, utan DOM och
  nät. Posttyperna beskrivs överst i filen.
- `onedrive.js`: inloggning och OneDrive, från Abroad men med den gemensamma inloggningssidan.
- `qr.js`, `vendor/jsQR`: QR-kod, ritare och läsare, från Abroad.
- `sw.js`: nätet först, sparad kopia offline eller om nätet dröjer mer än 3 sekunder.
- `tests/`: `npm test` (Node 22). Kör dem vid varje ändring av `core.js` eller `weight.js`.
- Höj `APP_VERSION` i `index.html` och `CACHE_NAME` i `sw.js` vid varje ändring.
- Data: `pets.json` i `FamilyApps/Pets`, kopia i `localStorage` (`pets.data.v1`). En fil som inte
  går att läsa, eller kommer från en nyare version, skrivs aldrig över.
- Familjeapparna delar lagring och cacheminne när de öppnas från Familjeappar. `sw.js` får därför
  bara ta bort cacheminnen som börjar på `pets-`.

## Syfte

Samla allt om familjens djur (tre katter och en hund) på ett ställe:
- **Nödinformation:** för oss själva, och för en katt- eller hundvakt när vi är bortresta.
- **Vaktinstruktioner:** en för kattvakten (alla tre katterna) och en för hundvakten.
- **Fakta:** försäkring, veterinär, onlineveterinär, mat, vaccinationer.
- **Egen hälsojournal:** en enkel logg. Den riktiga journalen finns hos veterinären.
- **Viktspårning:** två av katterna ska gå ner i vikt, och en har fått en foderordination
  som ska loggas och följas upp.

## Beslut (2027-01-01)

- **Namn:** Pets, med repot `KarmaDonkey/Pets` (publikt, GitHub Pages), på adressen
  https://karmadonkey.github.io/Pets/.
- **Ingen fristående app:** Pets öppnas från en bricka i Familjeappar (terrakotta, 🐾) och får
  ingen egen hemskärmsikon och inget eget manifest. Brickan publiceras samtidigt som v1.0.
  På sikt kanske ingen av familjeapparna ska vara fristående; det är inte beslutat.
- **Ingen export eller import av säkerhetskopia.** Datan ligger i OneDrive, som därför är med
  redan i v1.0. Det är ett medvetet undantag från `familjeappar.md`. Inget riktigt fylls i innan
  synken fungerar.
- **Gränssnitt på svenska**, så att en svensk djurvakt förstår allt.
- **Allt delas** med dottern. Det finns ingen personlig del, så ingen mapp `Pets Personal`
  behövs.
- **Lagring:** OneDrive i `FamilyApps/Pets` med Ledgers appregistrering, enligt
  `monster/onedrive.md`. Använd inbjudningsformatet från Ledger v3.26 och Abroad v2.1
  (`#setup=<clientId>&folder=<driveId>|<itemId>`), aldrig `sharedWithMe`. Pets har en egen
  länk, eftersom länken pekar ut mappen, och nekar en länk till någon annan apps mapp.
  Utgå från Abroads `onedrive.js`. Första sparningen ska använda `If-None-Match: *`, så att två
  enheter inte skriver över varandra.
- **Vem loggar:** främst användaren, men dottern ska också kunna. Varje post visar vem.
- **Djurvakten får både ett vaktblad och en läslänk.** Vaktbladet kommer först: en PDF som kan
  skrivas ut eller skickas. Läslänken kommer senare: en sida som bara kan läsas och alltid är
  aktuell.
- **AI senare och frivilligt:** råd och tankar utifrån det jag loggar, med Claude-nyckeln
  från `familjeappar.json` som i Abroad. Ingen ny nyckel och ingen server.
- **Förebild:** Abroad för att samla information och dokument, Ledger för loggning.

## Innehåll per djur

- **Grunddata:** namn, art, ras, födelsedag, kön, kastrerad, chipnummer, foto, kännetecken.
- **Försäkring:** bolag, försäkringsnummer, självrisk, förnyelsedatum, skadenummer, telefon.
- **Kontakter:** veterinär, onlineveterinär (med inloggning *utan* lösenord i appen) och
  jourveterinär. Kontakterna kan vara gemensamma för alla djuren.
- **Mat:** vilket foder, mängd per dag i gram, antal mål, vad djuret inte får äta, ordinationen
  från veterinären (vad, av vem, från vilket datum).
- **Medicin och allergier.**
- **Vaccinationer och påminnelser:** senaste och nästa vaccination, avmaskning och
  försäkringsförnyelse. Dessa kan exporteras till kalendern (`.ics`), så att appen inte behöver
  skicka några aviseringar själv.
- **Det individuella för vakten:** gömställen och egenheter. Visas i gruppens vaktinstruktion.
- **Dokument:** försäkringsbrev och kvitton som foton eller PDF i djurets mapp i OneDrive,
  som i Abroad.

## Viktspårning

- **Två sätt att väga:** djuret ensamt på vågen, eller du själv och sedan du med djuret i famnen.
  Upp till tre gånger, och medianen sparas. Personens egen vikt sparas aldrig, bara skillnaderna.
- **Flera vågar:** personvåg (steg om 100 g) först, babyvåg (10 g) senare, och veterinärens våg.
  Stegen ändras i Inställningar. Varje vägning minns sin våg.
- **Takten** är en rät linje genom de senaste fyra veckorna, på en och samma hemmavåg. Den visas
  först efter tre vägningar under minst två veckor. Vågar blandas aldrig, eftersom de kan skilja mer
  än djuret går ner på flera veckor. Veterinärens vägningar syns i grafen men räknas inte in.
- **Felmarginalen** mellan två vägningar är två standardavvikelser av avrundningen, minst 50 g.
- **Viktplan per djur** med veterinärens siffror: start, mål, takt, gräns, hur mycket fodret får
  sänkas, vägningsintervall och återbesök. Inget av det är inbyggt. Utan plan visas bara vikten.
- **Tvåveckorskontrollen** jämför med en vägning minst två veckor tidigare, efter den senaste
  ändringen av fodret. Är vågen för grov för att avgöra saken säger appen det i stället för att
  föreslå en sänkning.
- **Fodermängden ändras aldrig av appen.** En ny mängd får ett startdatum, och de gamla finns kvar.
  Gällande mängd ersätter fältet "Mängd per dag" på djurkortet och i nödvyn.
- **Graf** med mållinje, trend och markering när fodret ändrades. Vågarna har olika form på punkten.
- **Påminnelser** visas på startsidan, det allvarligaste först. Inga aviseringar.

## Journal

- **Korta poster med datum**, till exempel "kräktes", "åt dåligt", "veterinärbesök" eller
  "bytt foder". Poster kan få etiketter, och foton när
  dokumenten i OneDrive finns.
- **Foderloggen** (v1.1): ett tryck per dag och djur: bara torrfoder, med blötmat, "åt lite eller
  inget" (med varning och ring-knapp) eller avvikelse med kommentar. En post per djur och dag, även
  om båda loggar. Missade dagar står som "inte loggat" och kan fyllas i efteråt.
- **Filter per djur och etikett**, så att man snabbt kan plocka fram underlag inför ett
  veterinärbesök.

## Vaktinstruktioner

Vi har oftast två vakter: en som tar hand om alla tre katterna och en annan som tar hand om
hunden. Därför finns det **en instruktion per grupp**, inte en per djur.

- **Grupper:** "Katterna" (alla tre) och "Hunden". Det går att lägga till fler grupper och flytta
  djur mellan dem.
- **En instruktion per grupp.** Den gemensamma delen kommer först: rutiner, matning och tider,
  kattlådor eller promenader, nycklar, larm, var saker finns, vad som är normalt och vad som är
  oroande, och när man ringer veterinären eller oss.
- **Avsnitt per djur i gruppen**, för det som är individuellt: dietfoder och mängd, gömställen,
  egenheter, medicin, vad djuret inte får äta och kännetecken.
  Avsnittet hämtar mat, medicin och chipnummer från djurkortet, så att uppgifterna bara behöver
  skrivas in på ett ställe.
- **Matskålarna är chipstyrda**, så att varje katt bara kommer åt sin egen mat. Bladet säger vad
  vakten gör om en skål krånglar.
- **En katt som inte äter är brådskande.** Det ska stå tydligt på kattbladet.
- **Fullmakt (utreds med vaktbladet):** får vakten söka vård, upp till vilken kostnad, och vem
  betalar?
- **Kontakter överst:** våra telefonnummer, veterinär, jour och försäkringsnummer för
  respektive djur.
- **Vaktbladet** görs per grupp med en knapp, som en utskrift eller PDF på svenska. Kattvakten
  får bara kattbladet och hundvakten bara hundbladet.
- **Läslänken senare:** förslaget är att vaktbladets PDF ligger i OneDrive med en fast läslänk och
  skrivs över när den uppdateras. Behöver testas, och kräver ett eget beslut om vad som får synas.
- **Ingen privat information** hamnar på bladet, till exempel lösenord eller portkoder, om vi
  inte själva väljer att lägga in det.

## Steg (ny ordning 2027-01-01)

1. **Test av inloggningssidan** på en riktig iPhone: klart (se nedan).
2. **v1.0 Grund och OneDrive (byggd):** djurkort (grunddata, litet foto, försäkring, mat, ordination,
   medicin och allergier), gemensamma kontakter med ring-knappar, nödvy per grupp (Katterna och
   Hunden), synk i `FamilyApps/Pets`, inbjudningslänk och QR-kod till dottern, service worker,
   "← Familjeappar" och brickan i Familjeappar.
3. **v1.1 Vikt och foder (byggd):** vägning, viktplan, graf, takt och foderlogg.
4. **v1.2 Lägg till från papper eller skärmbild** (se nedan).
5. **v1.3 Vaktinstruktioner:** en gemensam del och avsnitt per djur, och ett vaktblad per grupp.
   Klart i början av februari 2027.
6. **v1.4 Journal och kalender:** journalposter, filter och `.ics`-export.
7. **Senare:** läslänk för vakten, dokument och foton i OneDrive, AI-råd.

Datamodellen är förberedd för synk från början: varje post har id, ändringstid och
raderingsstämpel. Synk, vikt och takt får automatiska tester.

## Lägg till från papper eller skärmbild (v1.2, planerad)

- **Källor:** veterinären, Jordbruksverket, försäkringsbolaget och annat om djuren.
- **Inmatning:** inklistrad text eller skärmbild, bilder från Foton, kameran eller PDF. Flera bilder
  åt gången.
- **Claude sorterar** uppgifterna med nyckeln i `familjeappar.json`, som i Abroad (`ai.js`). Ingen ny
  nyckel. Nyckeln delas inte med dottern om användaren inte väljer det.
- **Alltid granskning:** appen visar vad som är nytt och vad som ändras, och inget sparas förrän
  användaren har godkänt. Det som saknas i underlaget lämnas tomt. Krockar visas, inget skrivs över
  i tysthet.
- **Rätt djur** hittas på chipnummer och namn. Vid osäkerhet frågar appen.
- **Personuppgifter** om ägaren (namn, adress, personnummer) sparas inte. Appen säger att hela
  bilden skickas till Claude.
- **Den avlästa texten** sparas på djuret, utan personuppgifter. Bilden sparas inte förrän dokument i
  OneDrive finns.

## Gemensam inloggningssida (testad och i bruk, 2027-01-01)

För att slippa lägga till en adress i Azure för varje ny familjeapp:
- **Så fungerar det:** appen startar inloggningen själv, men Microsoft svarar till
  `https://karmadonkey.github.io/Familjeappar/auth.html`. Sidan läser appens namn i `state`
  (`pets.<slump>`) och skickar svaret vidare. Appen byter koden mot en inloggning med samma
  `redirect_uri`.
- **Testresultat (iOS 18.7, hemskärmsapp):** inloggning och tyst inloggning fungerar, och
  apparna delar lagring när de öppnas från Familjeappar. Pets föreslår därför kontot från Abroad
  eller Ledger och loggar in tyst första gången.
- **Vägen tillbaka till en annan mapp** (`/Pets/`) fungerar också, provat med v1.0.
- **Säkerhet:** sidan skickar bara vidare till appar i en fast lista, aldrig till en adress i länken.
- **Utanför:** Ledger, Abroad och Headspace behåller sin egen inloggning. **Plätt
  (föreningsbokföringen) hålls helt utanför** och ska fortsätta vara fristående.

## Användaren gör själv

- **Repot:** skapat 2027-01-01 (publikt).
- **Azure:** `Familjeappar/auth.html` är tillagd i Ledgers registrering. Klart.
- **Slå på i repot:** GitHub Pages och automatisk borttagning av grenar. Klart.
