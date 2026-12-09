import type { Request, Response } from 'express'
import Papa from 'papaparse'

import { feeImportColumnNames } from '../../helpers/feeImport.helpers.js'

export default function handler(_request: Request, response: Response): void {
  response
    .attachment('fees-import-template.csv')
    .type('text/csv')
    .send(Papa.unparse({ fields: [...feeImportColumnNames], data: [] }))
}
