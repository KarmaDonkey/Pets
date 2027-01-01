# Pets: projektbeskrivning

Läs det här först i en ny chatt om Pets. Gemensamma regler för alla projekt finns i
`KarmaDonkey/projekt-nav` (`konventioner/gemensamt.md`, `konventioner/familjeappar.md`,
`monster/onedrive.md`), och det här projektet följer dem. Förebilder: `KarmaDonkey/Abroad`
(samla information, OneDrive, Claude-nyckeln) och `KarmaDonkey/Ledger` (loggning,
inbjudningskoden).

## Status (2027-01-01)

**v1.0 är byggd** (djurkort, kontakter, nödvy, OneDrive, inbjudan), med brickan i Familjeappar
v1.9. Testet av den gemensamma inloggningssidan gick igenom på iPhone 2027-01-01. Nästa steg är
v1.1 (vikt och foder). **Bygg inget nytt steg förrän användaren har sagt ja**, och fråga innan du
publicerar till `main`.

Repot är publikt. Djurens journal, ordinationer, försäkringsnummer, chipnummer, telefonnummer och
familjens restider skrivs aldrig här, bara i appen.

## Filer

- `index.html`: gränssnittet. Fälten på djurkortet och kontakterna står i `ANIMAL` och `CONTACT`.
- `core.js`: datamodell, sammanslagning och inbjudningslänkar, utan DOM och nät. Varje fält har
  en egen stämpel `[tid, vem]`. Fält och posttyper som versionen inte känner till bevaras.
- `onedrive.js`: inloggning och OneDrive, från Abroad men med den gemensamma inloggningssidan.
- `qr.js`, `vendor/jsQR`: QR-kod, ritare och läsare, från Abroad.
- `sw.js`: nätet först, sparad kopia offline eller om nätet dröjer mer än 3 sekunder.
- `tests/`: `npm test` (Node 22). Kör dem före varje ändring av `core.js`.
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

- **Vägningen i appen:** skriv in först din egen vikt och sedan din vikt med djuret i famnen.
  Appen räknar ut skillnaden och sparar vikten med datum. Den kan också ta vikten direkt, för
  hunden eller en vägning hos veterinären.
- **Bättre våg rekommenderas:** en personvåg visar ofta steg om 100 g, ungefär lika mycket som en
  katt bör gå ner på en till två veckor. En babyvåg med steg om 10 g räcker för alla djuren.
- **Målvikt per djur** med startvikt och startdatum.
- **Graf** över tid, med målet som en linje.
- **Takten:** förändring per vecka i gram och procent. Appen varnar om djuret går ner snabbare
  än den takt veterinären har angett. Takten fylls i per djur och är ingen inbyggd sanning.
  Utan angiven takt visas bara vikten, utan varningar.
- **Fodermängden ändras aldrig av appen.** Den kan visa att veterinärens råd om en justering kan
  vara aktuellt.
- **Äldre vägningar** kan läggas in i efterhand med rätt datum.
- **Påminnelse om vägning:** intervall per djur, till exempel varannan vecka, med en markering
  när en vägning är försenad.
- **Vågens osäkerhet:** en personvåg ger grova skillnader. Visa hellre ett glidande medelvärde
  än enskilda mätningar.

## Journal

- **Korta poster med datum**, till exempel "kräktes", "åt dåligt", "veterinärbesök" eller
  "bytt foder". Poster kan få etiketter, och foton när
  dokumenten i OneDrive finns.
- **Foderloggen** (byggs med vikten i v1.1): bock för följd ordination per dag, eller avvikelse med en kommentar.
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
3. **v1.1 Vikt och foder:** vägning, mål, graf, takt och foderlogg.
4. **v1.2 Vaktinstruktioner:** en gemensam del och avsnitt per djur, och ett vaktblad per grupp.
   Klart i början av februari 2027.
5. **v1.3 Journal och kalender:** journalposter, filter och `.ics`-export.
6. **Senare:** läslänk för vakten, dokument och foton i OneDrive, AI-råd.

Datamodellen är förberedd för synk från början: varje post har id, ändringstid och
raderingsstämpel. Synk, vikt och takt får automatiska tester.

## Gemensam inloggningssida (testad och i bruk, 2027-01-01)

För att slippa lägga till en adress i Azure för varje ny familjeapp:
- **Så fungerar det:** appen startar inloggningen själv, men Microsoft svarar till
  `https://karmadonkey.github.io/Familjeappar/auth.html`. Sidan läser appens namn i `state`
  (`pets.<slump>`) och skickar svaret vidare. Appen byter koden mot en inloggning med samma
  `redirect_uri`.
- **Testresultat (iOS 18.7, hemskärmsapp):** inloggning och tyst inloggning fungerar, och
  apparna delar lagring när de öppnas från Familjeappar. Pets föreslår därför kontot från Abroad
  eller Ledger och loggar in tyst första gången.
- **Återstår:** vägen tillbaka till en *annan* mapp (`/Pets/`) provas på iPhone med v1.0. Om den
  inte fungerar läggs Pets adress in i Azure som vanligt.
- **Säkerhet:** sidan skickar bara vidare till appar i en fast lista, aldrig till en adress i länken.
- **Utanför:** Ledger, Abroad och Headspace behåller sin egen inloggning. **Plätt
  (föreningsbokföringen) hålls helt utanför** och ska fortsätta vara fristående.

## Användaren gör själv

- **Repot:** skapat 2027-01-01 (publikt).
- **Azure:** `Familjeappar/auth.html` är tillagd i Ledgers registrering. Klart.
- **Slå på i repot:** GitHub Pages och automatisk borttagning av grenar. Klart.
