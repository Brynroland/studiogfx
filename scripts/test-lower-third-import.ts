import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { parseLowerThirdTextLines, parseLowerThirdWorksheet } from '../src/utils/lowerThirdImport.ts';

function parseRows(rows: unknown[][], firstRowHasHeaders = false, hasSegmentColumn = true) {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), 'Lower Thirds');
  const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
  const decoded = XLSX.read(bytes, { type: 'buffer' });
  return parseLowerThirdWorksheet(decoded.Sheets[decoded.SheetNames[0]], firstRowHasHeaders, hasSegmentColumn);
}

const exampleRows = [
  ['KAMPALA', 'JOSEPH SERWADDA', 'THE NICE WAY OF THIS'],
  ['ENTEBBE', 'NEWS STORY ONE', 'THE NICE WAY OF THIS'],
  ['MASAKA', 'THE GRAPHICS LOOKS TODAY', 'EXPLANATION NOW'],
  ['PLEASE SAVE ME', 'HFHFHFHFHHHHHHHH', ''],
];

const standardRecords = parseRows(exampleRows);
assert.deepEqual(
  standardRecords.map(({ segment, headline, description }) => ({ segment, headline, description })),
  exampleRows.map(([segment, headline, description]) => ({ segment, headline, description }))
);
assert.equal(standardRecords[3].description, '');

const rowsWithBlank = parseRows([exampleRows[0], [], ['', '', ''], exampleRows[1]]);
assert.equal(rowsWithBlank.length, 4);
assert.deepEqual(
  rowsWithBlank.slice(1, 3).map(({ segment, headline, description }) => ({ segment, headline, description })),
  [
    { segment: '', headline: '', description: '' },
    { segment: '', headline: '', description: '' },
  ]
);
assert.equal(rowsWithBlank[3].headline, 'NEWS STORY ONE');

const tenRecords = parseRows(
  Array.from({ length: 12 }, (_, index) => [`LOC${index + 1}`, `Headline ${index + 1}`, `Description ${index + 1}`])
);
assert.equal(tenRecords.length, 12);
assert.equal(tenRecords[11].headline, 'Headline 12');

assert.equal(parseRows([['Kampala', 'Café 東京 😀', 'Résumé']])[0].headline, 'Café 東京 😀');
assert.equal(parseRows([['Kampala', 42, '']])[0].headline, '42');

const headedRecords = parseRows(
  [['Location / Segment', 'Headline', 'Description'], ['Kampala', 'Story', '']],
  true
);
assert.equal(headedRecords.length, 1);
assert.equal(headedRecords[0].excelRow, 2);
assert.equal(headedRecords[0].description, '');

const reorderedHeadersRecords = parseRows(
  [
    [],
    ['Description', 'Location / Segment', 'Headline'],
    ['A description mentioning headline details', 'Kampala', 'NEWS HEADLINE'],
  ]
);
assert.equal(reorderedHeadersRecords.length, 1);
assert.equal(reorderedHeadersRecords[0].excelRow, 3);
assert.equal(reorderedHeadersRecords[0].segment, 'Kampala');
assert.equal(reorderedHeadersRecords[0].headline, 'NEWS HEADLINE');
assert.equal(reorderedHeadersRecords[0].description, 'A description mentioning headline details');

const reorderedTwoLineHeaders = parseRows(
  [['Description', 'Headline'], ['Story description', 'NEWS HEADLINE']]
);
assert.equal(reorderedTwoLineHeaders[0].headline, 'NEWS HEADLINE');
assert.equal(reorderedTwoLineHeaders[0].description, 'Story description');

const footballRecords = parseRows(
  [['Headline', 'Description'], ['TEAM NEWS: UNITED', 'The manager confirmed the starting lineup.']],
  true,
  false
);
assert.equal(footballRecords[0].segment, '');
assert.equal(footballRecords[0].headline, 'TEAM NEWS: UNITED');
assert.equal(footballRecords[0].description, 'The manager confirmed the starting lineup.');
const descriptionOnlyRecord = parseRows([['', 'Description']], false, false)[0];
assert.equal(descriptionOnlyRecord.headline, '');
assert.equal(descriptionOnlyRecord.description, 'Description');

const twoLineNewsRecords = parseRows(
  [['NEWS HEADLINE', 'Story description']],
  false,
  false
);
assert.equal(twoLineNewsRecords[0].segment, '');
assert.equal(twoLineNewsRecords[0].headline, 'NEWS HEADLINE');
assert.equal(twoLineNewsRecords[0].description, 'Story description');

const footballTextRecords = parseLowerThirdTextLines(
  ['TEAM NEWS: UNITED', 'The manager confirmed the starting lineup.', 'INJURY UPDATE', 'The striker is ruled out.'],
  false
);
assert.deepEqual(
  footballTextRecords.map(({ headline, description }) => ({ headline, description })),
  [
    { headline: 'TEAM NEWS: UNITED', description: 'The manager confirmed the starting lineup.' },
    { headline: 'INJURY UPDATE', description: 'The striker is ruled out.' },
  ]
);
assert.deepEqual(
  parseLowerThirdTextLines(['KAMPALA', 'JOSEPH SERWADDA', 'THE NICE WAY OF THIS']).map(
    ({ segment, headline, description }) => ({ segment, headline, description })
  ),
  [{ segment: 'KAMPALA', headline: 'JOSEPH SERWADDA', description: 'THE NICE WAY OF THIS' }],
  'existing segment/headline/description TXT imports retain their prior mapping'
);

assert.throws(() => parseRows([['', '', ''], ['', '', '']]), /No usable data/);
const missingHeadlineRecord = parseRows([['Kampala', '', 'Description remains here']])[0];
assert.equal(missingHeadlineRecord.segment, 'Kampala');
assert.equal(missingHeadlineRecord.headline, '');
assert.equal(missingHeadlineRecord.description, 'Description remains here');
const missingDescriptionRecord = parseRows([['Kampala', 'Headline', '']])[0];
assert.equal(missingDescriptionRecord.headline, 'Headline');
assert.equal(missingDescriptionRecord.description, '');

if (process.argv[2]) {
  const workbook = XLSX.utils.book_new();
  const fixtureRows = process.argv[3] === '--many'
    ? Array.from({ length: 12 }, (_, index) => [`LOC${index + 1}`, `Headline ${index + 1}`, `Description ${index + 1}`])
    : exampleRows;
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(fixtureRows), 'Lower Thirds');
  XLSX.writeFile(workbook, process.argv[2]);
}

console.log('Lower-third XLSX import tests passed.');