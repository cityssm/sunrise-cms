import type { Request, Response } from 'express'

import importFees from '../../database/importFees.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'
import {
  type FeeImportRow,
  validateFeeImportRow
} from '../../helpers/feeImport.helpers.js'

export default function handler(request: Request, response: Response): void {
  const submittedRows = Array.isArray(request.body.rows)
    ? (request.body.rows as FeeImportRow[])
    : []
  const rows = submittedRows.map((row) => validateFeeImportRow(row))

  if (
    rows.every((row) => row.skip ?? false) ||
    rows.some((row) => !(row.skip ?? false) && row.errors.length > 0)
  ) {
    response.status(400).json({
      success: false,
      errorMessage:
        'Include at least one row and correct or skip all rows with errors before importing.',
      rows
    })
    return
  }

  const database = getDatabaseConnection()

  try {
    importFees(
      rows,
      request.body.deleteExistingFees === true ||
        request.body.deleteExistingFees === '1',
      request.session.user as User,
      database
    )

    response.redirect(`${response.locals.urlPrefix}/admin/fees`)
  } finally {
    database.close()
  }
}
