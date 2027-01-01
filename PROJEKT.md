# Pets: projektbeskrivning

Läs det här först i en ny chatt om Pets. Gemensamma regler för alla projekt finns i
`KarmaDonkey/projekt-nav` (`konventioner/gemensamt.md`, `konventioner/familjeappar.md`,
`monster/onedrive.md`), och det här projektet följer dem. Förebilder: `KarmaDonkey/Abroad`
(samla information, OneDrive, Claude-nyckeln) och `KarmaDonkey/Ledger` (loggning,
inbjudningskoden).

## Status (2027-01-01)

**v1.4 är live** (djurkort, kontakter, OneDrive, vikt, foderlogg, inläsning, "Inte min dator",
vaktblad och pärm). **v1.5 är byggd** (journal och kalender). Läsningen med riktiga Claude,
utskrift från telefon och kalenderfilen på en riktig iPhone är ännu inte provade.
**Bygg inget nytt steg förrän användaren har sagt ja**, och fråga innan du publicerar till `main`.

Repot är publikt. Djurens journal, ordinationer, försäkringsnummer, chipnummer, telefonnummer och
familjens restider skrivs aldrig här, bara i appen.

## Filer

- `index.html`: gränssnittet.
- `fields.js`: fälten på djurkort, kontakter, viktplan och fodermängd. Formulären och inläsningen
  använder samma lista. Byt aldrig namn på en nyckel, den står i datafilen.
- `core.js`: datamodell, sammanslagning och inbjudningslänkar, utan DOM och nät. Varje fält har
  en egen stämpel `[tid, vem]`. Fält och posttyper som versionen inte känner till bevaras.
- `weight.js`: vägningar, takt, fodermängder, foderlogg och vad som ska påminnas om, utan DOM och
  nät. Posttyperna beskrivs överst i filen.
- `import.js`: vad Claude ska leta efter, kontroll av svaret, vilket djur det gäller och jämförelse
  med det som finns. Utan DOM och nät.
- `ai.js`, `vendor/anthropic-sdk`: anropet till Claude, från Abroad.
- `guest.js`: läget "Inte min dator". Allt som Pets sparar på enheten går genom `box`. Använd aldrig
  `localStorage` direkt.
- `onedrive.js`: inloggning och OneDrive, från Abroad men med den gemensamma inloggningssidan.
- `qr.js`, `vendor/jsQR`: QR-kod, ritare och läsare, från Abroad.
- `sw.js`: nätet först, sparad kopia offline eller om nätet dröjer mer än 3 sekunder.
- `tests/`: `npm test` (Node 22). Kör dem vid varje ändring av `core.js`, `weight.js`,
  `fields.js` eller `import.js`.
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
- **Ingen export eller import av säkerhetskopia.** (En läsbar pärm som PDF är något annat, se nedan.) Datan ligger i OneDrive, som därför är med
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

- **Poster med datum och typ** (v1.5): veterinärbesök, vaccination, avmaskning, symtom, medicin, mat,
  skötsel och annat. En ny post kan gälla flera djur, och blir då en post per djur. Foton senare.
- **Bokade besök** är poster med ett datum framåt, gärna med tid.
- **Nästa gång** är en påminnelse. Den försvinner med "Klart", eller när en senare post med samma typ
  och rubrik finns. Två olika vaccin ersätter aldrig varandra.
- **Kommande** på startsidan visar två veckor framåt, och påminnelser som har passerat.
- **Försäkringens förnyelse** antas återkomma varje år samma dag.
- **Kalenderfilen** (`.ics`, `journal.js`) har bara djurets namn och vad det gäller, aldrig
  anteckningar, eftersom en kalender ofta delas med fler. Samma händelse har alltid samma id.
- **Inläsningen** ger också journalposter, till exempel ur ett vaccinationsintyg.
- Journalen är med i pärmen men inte på vaktbladet.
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
- **Vaktbladet** görs per grupp. Kattvakten får bara kattbladet och hundvakten bara hundbladet.
- **Läslänken senare:** vaktbladets PDF ligger redan på samma plats i OneDrive och skrivs över när
  den görs om, så en fast läslänk kan peka på den. Kräver ett eget beslut om vad som får synas.
- **Koder:** användaren vill kunna ha fullständiga uppgifter på bladet. Avsnitt med kod eller
  nyckelinformation är därför med, men märks tydligt och kan väljas bort före utskrift.

### Så är det byggt (v1.4)
- `sitter.js`: inläsning av en gammal instruktion, vad som kan väljas bort (`parts`) och vad bladet
  säger (`content`). `pdf.js` och `docx.js` gör filer av samma innehåll. `docx.js` läser också Word
  och tar ut bilder ur PDF. `photos.js`: bilderna.
- Poster: `sitter` (id `sitter-cats`/`sitter-dogs`), `section`, `photo` och `print` (id `print-cats`,
  `print-dogs`, `print-binder`).
- **Bilderna** ligger som `photos/<id>.jpg` i Pets-mappen, inte i `pets.json`. Telefonen har en kopia
  i cachen `pets-photos`, som `sw.js` aldrig får ta bort: där kan finnas bilder som inte har hunnit
  till OneDrive.
- **Mängden mat** hämtas från foderloggen, även ändringar under resan. Den skrivs aldrig i avsnitten.
- **Påminnelsen** jämför ett fingeravtryck av bladets innehåll, och visas från två veckor före resan.
- **Inläsningen** numrerar bilderna, så att Claude kan säga vart de hör. Gamla resedatum läses inte in.
- **Fullmakten** är ett kort stycke att skriva under på papper. Den är inte granskad av en jurist.

## Steg (ny ordning 2027-01-01)

1. **Test av inloggningssidan** på en riktig iPhone: klart (se nedan).
2. **v1.0 Grund och OneDrive (byggd):** djurkort (grunddata, litet foto, försäkring, mat, ordination,
   medicin och allergier), gemensamma kontakter med ring-knappar, nödvy per grupp (Katterna och
   Hunden), synk i `FamilyApps/Pets`, inbjudningslänk och QR-kod till dottern, service worker,
   "← Familjeappar" och brickan i Familjeappar.
3. **v1.1 Vikt och foder (byggd):** vägning, viktplan, graf, takt och foderlogg.
4. **v1.2 Lägg till från papper eller skärmbild (byggd)** (se nedan).
5. **v1.3 "Inte min dator" (byggd):** för lånade datorer (se nedan).
6. **v1.4 Vaktinstruktioner och pärm (byggd):** ett vaktblad per grupp och hela appen som en pärm, som
   PDF och Word, med en kopia i OneDrive.
7. **v1.5 Journal och kalender (byggd):** journalposter, filter, påminnelser och `.ics`-filer.
8. **Senare:** läslänk för vakten, dokument och foton i OneDrive, AI-råd.

Datamodellen är förberedd för synk från början: varje post har id, ändringstid och
raderingsstämpel. Synk, vikt och takt får automatiska tester.

## Lägg till från papper eller skärmbild (v1.2)

- **Källor:** veterinären, Jordbruksverket, försäkringsbolaget och annat om djuren.
- **Inmatning:** inklistrad text eller skärmbild, bilder från Foton, kameran eller PDF, högst 12
  bilder och filer åt gången. Mycket höga skärmbilder delas i bitar.
- **Claude sorterar** med nyckeln i `familjeappar.json`, som i Abroad. En kopia ligger på telefonen
  (`pets.claudeKey`) och tas bort när man kopplar från OneDrive. Nyckeln ligger aldrig i `pets.json`.
  Dottern behöver lägga in en nyckel på sin egen telefon för att kunna läsa in.
- **Alltid granskning:** allt kan rättas innan det sparas. Nytt är förvalt. Det som ersätter något
  visas med det gamla värdet och är **inte** förvalt. Allergier, medicin och anteckningar läggs till
  efter det som står där. Det som saknas eller är osäkert lämnas tomt och nämns.
- **Rätt djur** hittas i appen på chipnummer, sedan namn. Djurens namn skickas inte till Claude. Vid
  osäkerhet väljer användaren.
- **Kontakter** hittas på telefonnummer eller namn, så att samma klinik inte läggs in två gånger.
- **Personuppgifter** om ägaren ska inte komma med i svaret, och personnummer i löpande text tas bort
  av appen. Hela bilden skickas till Claude, och det står i rutan innan man läser in.
- **Papprets text** sparas på djuret (posttyp `source`) och kan tas bort. Bilden sparas inte.

## Pärm (v1.4)

Allt i appen som ett dokument: djuren (även arkiverade), kontakter, viktplaner, vikter, inlästa
papper och instruktionerna med bilder. Man väljer bort det som inte ska med, och valen sparas.
- För att ha med på resan utan att vara beroende av telefonen.
- För att behålla allt om familjen slutar använda Pets.
- Foderloggen och foderhistoriken är inte med, bara mängden som gäller nu.
- Kopior ligger i OneDrive som `documents/sitter-cats`, `documents/sitter-dogs` och
  `documents/binder`, i `.pdf` och `.docx`. De skrivs över varje gång.

## Läget "Inte min dator" (v1.3)

Reglerna står i `konventioner/familjeappar.md` i projekt-nav, under "Nödåtkomst utan telefon".
- Valet görs **innan** man loggar in, på startsidan eller i Inställningar. En rad med "Logga ut"
  syns hela tiden medan man är inloggad.
- Uppgifter, inloggning och Claude-nyckel finns bara i minnet. Inget i `localStorage`, ingen `sw.js`
  och ingen cache. I `sessionStorage` ligger valet, och under inloggningen det som behövs för att
  komma tillbaka från Microsoft.
- Lämnar man sidan töms den, så att bakåtknappen inte visar något. Omladdning kräver ny inloggning.
- Utloggning tar bort allt som Pets har sparat, men rör inte de andra apparna, och går sedan till
  Microsofts utloggning. **Valet ligger kvar tills fliken stängs**, annars skulle appen kunna logga
  in på vanligt sätt och börja spara om man går tillbaka. Det är ett medvetet avsteg från att rensa
  hela `sessionStorage`.
- Ändringar sparas direkt. Har något inte hunnit till OneDrive varnar appen innan fliken stängs.
- **Den delade mappen** hittas genom `petsFolder` i `familjeappar.json`, i personens eget OneDrive.
  Den skrivs när en telefon med v1.3 synkar mot en delad mapp, så det måste ha hänt en gång först.
- Det går inte att skapa familjens mapp eller lägga in en Claude-nyckel i det här läget.
- `sw.js` registreras bara där Pets används, så ett besök på en lånad dator lämnar inget före valet.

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
