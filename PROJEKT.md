# Pets: projektbeskrivning

Läs det här först i en ny chatt om Pets. Gemensamma regler för alla projekt finns i
`KarmaDonkey/projekt-nav` (`konventioner/gemensamt.md`, `konventioner/familjeappar.md`,
`monster/onedrive.md`), och det här projektet följer dem. Förebilder: `KarmaDonkey/Abroad`
(samla information, OneDrive, Claude-nyckeln) och `KarmaDonkey/Ledger` (loggning,
inbjudningskoden).

## Status (2027-01-01)

Repot är skapat. Inget är byggt. **Planera först och bygg ingenting förrän användaren har sagt
ja.** Fråga innan du publicerar till `main`.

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
  https://karmadonkey.github.io/Pets/. En bricka i Familjeappar.
- **Gränssnitt på svenska**, så att en svensk djurvakt förstår allt.
- **Allt delas** med dottern. Det finns ingen personlig del, så ingen mapp `Pets Personal`
  behövs.
- **Lagring:** OneDrive i `FamilyApps/Pets` med Ledgers appregistrering, enligt
  `monster/onedrive.md`. Använd inbjudningsformatet från Ledger v3.26 och Abroad v2.1
  (`#setup=<clientId>&folder=<driveId>|<itemId>`), aldrig `sharedWithMe`.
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
- **Målvikt per djur** med startvikt och startdatum.
- **Graf** över tid, med målet som en linje.
- **Takten:** förändring per vecka i gram och procent. Appen varnar om djuret går ner snabbare
  än den takt veterinären har angett. Takten fylls i per djur och är ingen inbyggd sanning.
- **Påminnelse om vägning:** intervall per djur, till exempel varannan vecka, med en markering
  när en vägning är försenad.
- **Vågens osäkerhet:** en personvåg ger grova skillnader. Visa hellre ett glidande medelvärde
  än enskilda mätningar.

## Journal

- **Korta poster med datum**, till exempel "kräktes", "åt dåligt", "veterinärbesök" eller
  "bytt foder". Poster kan få foton och etiketter.
- **Foderloggen:** bock för följd ordination per dag, eller avvikelse med en kommentar.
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
- **Kontakter överst:** våra telefonnummer, veterinär, jour och försäkringsnummer för
  respektive djur.
- **Vaktbladet** görs per grupp med en knapp, som en utskrift eller PDF på svenska. Kattvakten
  får bara kattbladet och hundvakten bara hundbladet.
- **Läslänken senare:** samma innehåll per grupp, som en fil i OneDrive som delas med en läslänk.
  Det kräver ett eget beslut om vad som får synas.
- **Ingen privat information** hamnar på bladet, till exempel lösenord eller portkoder, om vi
  inte själva väljer att lägga in det.

## Steg

1. **v1.0 Grund:** repo, manifest, ikoner, service worker, länken "← Familjeappar" och djurkort
   med grunddata, kontakter, försäkring och mat. Sparas bara lokalt.
2. **v1.1 OneDrive:** delad mapp, inbjudningslänk och QR-kod till dottern.
3. **v1.2 Vikt:** vägningen i appen, mål, graf och takt.
4. **v1.3 Journal och foder:** journalposter och foderlogg.
5. **v1.4 Vaktinstruktioner och kalender:** grupperna Katterna och Hunden, instruktioner med
   en gemensam del och avsnitt per djur, PDF-blad per grupp och `.ics`-export.
6. **Senare:** läslänk för vakten, dokument och foton i OneDrive, AI-råd, och brickan i
   Familjeappar.

## Gemensam inloggningssida (idé, inte beslutad, 2027-01-01)

En tanke för att slippa Azure för varje ny app:
- **Så fungerar det:** alla nya familjeappar loggar in via samma sida i Familjeappar, till
  exempel `karmadonkey.github.io/Familjeappar/auth.html`. Sidan skickar sedan tillbaka till rätt
  app, och då behövs bara en enda adress i Azure.
- **Först ett test:** en liten testsida, provad på en riktig iPhone både i Safari och som
  hemskärmsapp. Risken är att iPhone öppnar sidan utanför appen, så att inloggningen inte kommer
  tillbaka. Bygg ingenting mer förrän testet har gått igenom.
- **Om testet går igenom:** Pets och Headspace använder sidan. Om det inte går igenom läggs
  appens adress in i Azure som vanligt.
- **Säkerhet:** sidan får bara skicka vidare till egna appar på `karmadonkey.github.io`.
- **Utanför:** Ledger och Abroad behåller sin egen inloggning. **Plätt (föreningsbokföringen)
  hålls helt utanför** och ska fortsätta vara fristående.

## Användaren gör själv

- **Repot:** skapat 2027-01-01 (publikt).
- **Azure** (behövs inte om den gemensamma inloggningssidan fungerar): lägg till `https://karmadonkey.github.io/Pets/` som **Ensidesprogram** i Ledgers
  registrering (live.com-kontot), före steg 2.
- **Slå på i repot:** GitHub Pages och "Automatically delete head branches".
