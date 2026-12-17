import { debuglog } from 'node:util'

import type { Request, Response } from 'express'

import updateContractTransactionDetails, {
  type ContractTransactionDetailsUpdateForm
} from '../../database/updateContractTransactionDetails.js'
import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'

const debug = debuglog(
  `${DEBUG_NAMESPACE}:handlers:contracts:doUpdateTransactionReport`
)

export type DoUpdateTransactionReportResponse =
  | {
      success: false
      errorMessage: string
    }
  | {
      success: true
    }

export default function handler(
  request: Request<unknown, unknown, ContractTransactionDetailsUpdateForm>,
  response: Response<DoUpdateTransactionReportResponse>
): void {
  const database = getDatabaseConnection()

  try {
    const success = updateContractTransactionDetails(
      request.body,
      request.session.user as User,
      database
    )

    response.json(
      success
        ? { success }
        : {
            success: false,
            errorMessage: 'Transaction not found.'
          }
    )
  } catch (error) {
    debug(JSON.stringify(error, undefined, 2))
    response
      .status(500)
      .json({ success: false, errorMessage: 'Database error.' })
  } finally {
    database.close()
  }
}
