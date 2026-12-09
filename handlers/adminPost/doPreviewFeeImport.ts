import type { Request, Response } from 'express'

import { parseFeeImportCsv } from '../../helpers/feeImport.helpers.js'

export default function handler(request: Request, response: Response): void {
  const { file } = request as Request & { file?: Express.Multer.File }

  if (file === undefined) {
    response.status(400).json({
      success: false,
      errorMessage: 'Please choose a CSV file to upload.'
    })
    return
  }

  const rows = parseFeeImportCsv(file.buffer.toString('utf8'))

  response.json({
    success: true,
    rows
  })
}
