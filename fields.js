/*
  Pets: which fields there are. Used by the forms in index.html and by import.js.
  A field is [key, label, type, options]. Keys are stored in pets.json, so they are never renamed.
*/
export const GROUPS = [
  { id: 'cats', name: 'Katterna', one: 'Katt', icon: '🐱' },
  { id: 'dogs', name: 'Hunden', one: 'Hund', icon: '🐶' }
];
export const ANIMAL = [
  ['Grunddata', [
    ['name', 'Namn', 'text', { required: true }],
    ['group', 'Katt eller hund', 'select', { options: GROUPS.map((g) => [g.id, g.one]), required: true }],
    ['breed', 'Ras'], ['birth', 'Född', 'date'],
    ['sex', 'Kön', 'select', { options: [['f', 'Hona'], ['m', 'Hane']] }],
    ['neutered', 'Kastrerad', 'select', { options: [['y', 'Ja'], ['n', 'Nej']] }],
    ['chip', 'Chipnummer', 'text', { numeric: true }],
    ['registered', 'Registrerad hos Jordbruksverket', 'select', { options: [['y', 'Ja'], ['n', 'Nej']] }],
    ['marks', 'Kännetecken', 'area']]],
  ['Försäkring', [
    ['insCompany', 'Försäkringsbolag'], ['insNumber', 'Försäkringsnummer'], ['insDeductible', 'Självrisk'],
    ['insRenewal', 'Förnyas', 'date'], ['insNotes', 'Anteckningar', 'area']]],
  ['Mat', [
    ['food', 'Foder'], ['foodAmount', 'Mängd per dag'], ['meals', 'Antal mål per dag'],
    ['foodForbidden', 'Får inte äta', 'area'], ['foodNotes', 'Anteckningar', 'area']]],
  ['Ordination från veterinären', [
    ['rx', 'Ordination', 'area'], ['rxBy', 'Ordinerad av'], ['rxFrom', 'Gäller från', 'date']]],
  ['Medicin och allergier', [
    ['medicine', 'Medicin', 'area'], ['allergies', 'Allergier', 'area']]]
];
export const ROLES = [['emergency', 'Jourveterinär'], ['vet', 'Veterinär'], ['online', 'Onlineveterinär'], ['family', 'Vi'], ['backup', 'Reservkontakt'], ['insurance', 'Försäkring'], ['other', 'Annan']];
export const CONTACT = [['', [
  ['role', 'Typ', 'select', { options: ROLES, required: true }], ['name', 'Namn', 'text', { required: true }],
  ['phone', 'Telefon', 'tel'], ['address', 'Adress', 'area'], ['email', 'E-post', 'email'], ['web', 'Webbplats', 'url'],
  ['notes', 'Anteckningar', 'area', { hint: 'Till exempel öppettider. Skriv inga lösenord här.' }]]]];

// The vet's numbers. All are optional: without a pace there are no verdicts, only the weight.
export const PLAN = [['Mål', [
  ['start', 'Startvikt (kg)', 'kg'], ['startDate', 'Startdatum', 'date'], ['target', 'Målvikt (kg)', 'kg']]],
['Takt från veterinären', [
  ['rateMin', 'Lägsta takt (% per vecka)', 'num'], ['rateMax', 'Högsta önskade takt (% per vecka)', 'num'],
  ['rateStop', 'Aldrig mer än (% per vecka)', 'num']]],
['Om vikten inte går ner', [
  ['cutMin', 'Sänk fodret med minst (%)', 'num'], ['cutMax', 'Sänk fodret med högst (%)', 'num']]],
['Uppföljning', [
  ['weighEvery', 'Väg var … dag', 'num', { hint: '14 betyder varannan vecka.' }],
  ['revisitBy', 'Återbesök senast', 'date'], ['revisitNote', 'Om återbesöket', 'area']]]];
export const RATION = [['', [
  ['from', 'Gäller från', 'date', { required: true }], ['dry', 'Bara torrfoder (g per dag)', 'num'],
  ['mixDry', 'Med blötmat: torrfoder (g per dag)', 'num'], ['mixWet', 'Med blötmat: påsar per dag', 'num'],
  ['kcal', 'Energi (kcal per dag)', 'num'], ['notes', 'Anteckningar', 'area']]]];

// For the sitter, one record per group: id 'sitter-' + group.
const YES_NO = { options: [['y', 'Ja'], ['n', 'Nej']] };
export const SITTER = [['Resan', [
  ['from', 'Från och med', 'date'], ['to', 'Till och med', 'date'], ['name', 'Vaktens namn'], ['pay', 'Ersättning'],
  ['greeting', 'Hälsning först', 'area'], ['goodbye', 'Hälsning sist', 'area']]],
['Om ett djur blir sjukt', [
  ['careOk', 'Får vakten söka vård om ni inte går att nå?', 'select', YES_NO],
  ['careLimit', 'Högsta kostnad utan att ni har sagt ja'], ['carePay', 'Så betalas vården', 'area']]]];
// A heading with its text, in the order the family wants. Photos are records of their own (kind 'photo').
export const SECTION = [['title', 'Rubrik', 'text', { required: true }], ['text', 'Text', 'area'],
  ['secret', 'Innehåller kod eller nyckelinformation', 'select', YES_NO]];
export const HEADINGS = ['Rutin', 'Mat', 'Vatten', 'Kattlåda', 'Promenader', 'Medicin', 'Adress', 'Vägbeskrivning', 'Nycklar och koder', 'Sopor', 'Städning', 'Vad som är normalt', 'När du ska ringa oss'];
export const TYPES = [['vet', 'Veterinärbesök'], ['vaccine', 'Vaccination'], ['deworm', 'Avmaskning'], ['symptom', 'Symtom'], ['medicine', 'Medicin'], ['food', 'Mat'], ['care', 'Skötsel'], ['other', 'Annat']];
export const JOURNAL = [['', [
  ['type', 'Typ', 'select', { options: TYPES, required: true }], ['title', 'Rubrik', 'text', { hint: 'Till exempel vilket vaccin. Kan vara tom.' }],
  ['date', 'Datum', 'date', { required: true, hint: 'Ett bokat besök kan ha ett datum framåt i tiden.' }], ['time', 'Tid', 'time'], ['text', 'Anteckning', 'area'],
  ['next', 'Nästa gång', 'date', { hint: 'Till exempel nästa vaccination. Pets påminner två veckor före.' }]]]];
