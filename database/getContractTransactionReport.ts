import type { SQLInputValue } from 'node:sqlite'

import {
  dateIntegerToString,
  timeIntegerToString
} from '@cityssm/utils-datetime'

import {
  getDatabaseConnection,
  sanitizeLimit,
  sanitizeOffset
} from '../helpers/database.helpers.js'
import type { ContractTransaction } from '../types/record.types.js'

export type ContractTransactionReportRecord = ContractTransaction & {
  contractId: number
  contractNumber: string
  purchaserName: string
  deceasedName?: string
}

export type GetContractTransactionReportFilters = {
  transactionDay?: number | string
  transactionMonth?: number | string
  transactionYear?: number | string

  contractNumber?: string
  paymentTypeId?: number | string

  externalReceiptNumber?: string
  receiptNumberIsBlank?: boolean
}

export type GetContractTransactionReportOptions = {
  limit?: number | string
  offset?: number | string
}

export default function getContractTransactionReport(
  filters: GetContractTransactionReportFilters,
  options: GetContractTransactionReportOptions = {}
): {
  count: number
  transactions: ContractTransactionReportRecord[]
} {
  const database = getDatabaseConnection(true)

  database.function(
    'userFn_dateIntegerToString',
    { deterministic: true },
    (dateInteger: SQLInputValue) => dateIntegerToString(dateInteger as number)
  )

  database.function(
    'userFn_timeIntegerToString',
    { deterministic: true },
    (timeInteger: SQLInputValue) => timeIntegerToString(timeInteger as number)
  )

  const whereClauses = [
    't.recordDelete_timeMillis IS NULL',
    'c.recordDelete_timeMillis IS NULL'
  ]
  const sqlParameters: SQLInputValue[] = []

  const transactionYear = Math.trunc(Number(filters.transactionYear))
  if (
    filters.transactionYear !== undefined &&
    filters.transactionYear !== '' &&
    Number.isFinite(transactionYear)
  ) {
    whereClauses.push('CAST(t.transactionDate / 10000 AS INTEGER) = ?')
    sqlParameters.push(transactionYear)
  }

  const transactionMonth = Math.trunc(Number(filters.transactionMonth))
  if (
    filters.transactionMonth !== undefined &&
    filters.transactionMonth !== '' &&
    Number.isFinite(transactionMonth)
  ) {
    whereClauses.push('CAST((t.transactionDate % 10000) / 100 AS INTEGER) = ?')
    sqlParameters.push(transactionMonth)
  }

  const transactionDay = Math.trunc(Number(filters.transactionDay))
  if (
    filters.transactionDay !== undefined &&
    filters.transactionDay !== '' &&
    Number.isFinite(transactionDay)
  ) {
    whereClauses.push('t.transactionDate % 100 = ?')
    sqlParameters.push(transactionDay)
  }

  const contractNumber = (filters.contractNumber ?? '').trim()
  if (contractNumber.length > 0) {
    whereClauses.push(
      "INSTR(LOWER(COALESCE(c.contractNumber, '')), ?) > 0"
    )
    sqlParameters.push(contractNumber.toLowerCase())
  }

  const paymentTypeId = Math.trunc(Number(filters.paymentTypeId))
  if (
    filters.paymentTypeId !== undefined &&
    filters.paymentTypeId !== '' &&
    Number.isFinite(paymentTypeId)
  ) {
    whereClauses.push('t.paymentTypeId = ?')
    sqlParameters.push(paymentTypeId)
  }

  if (filters.receiptNumberIsBlank) {
    whereClauses.push("TRIM(COALESCE(t.externalReceiptNumber, '')) = ''")
  } else if ((filters.externalReceiptNumber?.trim().length ?? 0) > 0) {
    whereClauses.push(
      "INSTR(LOWER(COALESCE(t.externalReceiptNumber, '')), ?) > 0"
    )
    sqlParameters.push(
      filters.externalReceiptNumber?.trim().toLowerCase() ?? ''
    )
  }

  const sqlWhereClause = `WHERE ${whereClauses.join(' AND ')}`
  const hasPaging = options.limit !== undefined || options.offset !== undefined

  const count = hasPaging
    ? ((
        database
          .prepare(/* sql */ `
            SELECT
              COUNT(*) AS recordCount
            FROM
              ContractTransactions t
              INNER JOIN Contracts c ON t.contractId = c.contractId
              ${sqlWhereClause}
          `)
          .get(...sqlParameters) as { recordCount: number } | undefined
      )?.recordCount ?? 0)
    : 0

  let sql = /* sql */ `
    SELECT
      t.contractId,
      c.contractNumber,
      c.purchaserName,
      (
        SELECT
          GROUP_CONCAT(i.deceasedName, ', ')
        FROM
          ContractInterments i
        WHERE
          i.contractId = c.contractId
          AND i.recordDelete_timeMillis IS NULL
      ) AS deceasedName,
      t.transactionIndex,
      t.transactionDate,
      userFn_dateIntegerToString (t.transactionDate) AS transactionDateString,
      t.transactionTime,
      userFn_timeIntegerToString (t.transactionTime) AS transactionTimeString,
      t.transactionAmount,
      t.externalReceiptNumber,
      t.paymentTypeId,
      pt.paymentType,
      t.transactionNote
    FROM
      ContractTransactions t
      INNER JOIN Contracts c ON t.contractId = c.contractId
      LEFT JOIN PaymentTypes pt ON t.paymentTypeId = pt.paymentTypeId
      ${sqlWhereClause}
    ORDER BY
      t.transactionDate DESC,
      t.transactionTime DESC,
      t.contractId DESC,
      t.transactionIndex DESC
  `

  if (hasPaging) {
    sql += ` LIMIT ${sanitizeLimit(options.limit)} OFFSET ${sanitizeOffset(options.offset)}`
  }

  const transactions = database
    .prepare(sql)
    .all(...sqlParameters) as unknown as ContractTransactionReportRecord[]

  database.close()

  return {
    transactions,
    count: hasPaging ? count : transactions.length
  }
}
