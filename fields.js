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
export const ROLES = [['emergency', 'Jourveterinär'], ['vet', 'Veterinär'], ['online', 'Onlineveterinär'], ['family', 'Vi'], ['insurance', 'Försäkring'], ['other', 'Annan']];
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
