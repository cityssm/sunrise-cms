import type { DatabaseSync } from 'node:sqlite'

import {
  type DateString,
  type TimeString,
  dateIntegerToString,
  timeIntegerToString
} from '@cityssm/utils-datetime'

import updateContractTransaction from './updateContractTransaction.js'

export type ContractTransactionDetailsUpdateForm = {
  contractId: number | string
  transactionIndex: number | string
  paymentTypeId: number | string
  externalReceiptNumber: string
  transactionNote: string
}

export default function updateContractTransactionDetails(
  updateForm: ContractTransactionDetailsUpdateForm,
  user: User,
  database: DatabaseSync
): boolean {
  const transaction = database
    .prepare(/* sql */ `
      SELECT
        transactionAmount,
        transactionDate,
        transactionTime
      FROM
        ContractTransactions
      WHERE
        recordDelete_timeMillis IS NULL
        AND contractId = ?
        AND transactionIndex = ?
    `)
    .get(updateForm.contractId, updateForm.transactionIndex) as
    | {
        transactionAmount: number
        transactionDate: number
        transactionTime: number
      }
    | undefined

  if (transaction === undefined) {
    return false
  }

  return updateContractTransaction(
    {
      ...updateForm,
      transactionAmount: transaction.transactionAmount,
      transactionDateString: dateIntegerToString(
        transaction.transactionDate
      ) as DateString,
      transactionTimeString: timeIntegerToString(
        transaction.transactionTime
      ) as TimeString
    },
    user,
    database
  )
}
