import type { Request, Response } from 'express'

import importFees from '../../database/importFees.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'
import {
  type FeeImportRow,
  validateFeeImportRow
} from '../../helpers/feeImport.helpers.js'

export default function handler(request: Request, response: Response): void {
  const body = request.body as {
    deleteExistingFees?: boolean | string
    rows?: unknown
  }
  const submittedRows = Array.isArray(body.rows)
    ? (body.rows as FeeImportRow[])
    : []
  const rows = submittedRows.map((row) => validateFeeImportRow(row))

  if (
    rows.every((row) => row.skip ?? false) ||
    rows.some((row) => !(row.skip ?? false) && row.errors.length > 0)
  ) {
    response.status(400).json({
      errorMessage:
        'Include at least one row and correct or skip all rows with errors before importing.',
      rows,
      success: false
    })
    return
  }

  const database = getDatabaseConnection()

  try {
    importFees(
      rows,
      body.deleteExistingFees === true || body.deleteExistingFees === '1',
      request.session.user as User,
      database
    )

    response.redirect(`${response.locals.urlPrefix}/admin/fees`)
  } finally {
    database.close()
  }
}
