import Papa from 'papaparse';
import { feeImportColumnNames } from '../../helpers/feeImport.helpers.js';
export default function handler(_request, response) {
    response
        .attachment('fees-import-template.csv')
        .type('text/csv')
        .send(Papa.unparse({ data: [], fields: [...feeImportColumnNames] }));
}
