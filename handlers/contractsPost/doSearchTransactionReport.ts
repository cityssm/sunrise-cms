import type { Request, Response } from 'express'

import getContractTransactionReport, {
  type ContractTransactionReportRecord,
  type GetContractTransactionReportFilters
} from '../../database/getContractTransactionReport.js'

export type DoSearchTransactionReportRequest = Omit<
  GetContractTransactionReportFilters,
  'receiptNumberIsBlank'
> & {
  limit?: number | string
  offset?: number | string
  receiptNumberIsBlank?: boolean | string
}

export type DoSearchTransactionReportResponse = {
  transactions: ContractTransactionReportRecord[]

  count: number
  offset: number
}

export default function handler(
  request: Request<unknown, unknown, DoSearchTransactionReportRequest>,
  response: Response<DoSearchTransactionReportResponse>
): void {
  const result = getContractTransactionReport(
    {
      ...request.body,
      receiptNumberIsBlank:
        request.body.receiptNumberIsBlank === true ||
        request.body.receiptNumberIsBlank === 'true' ||
        request.body.receiptNumberIsBlank === '1'
    },
    {
      limit: request.body.limit,
      offset: request.body.offset
    }
  )

  const requestedOffset = Number(request.body.offset)

  response.json({
    transactions: result.transactions,

    count: result.count,
    offset:
      Number.isFinite(requestedOffset) && requestedOffset >= 0
        ? Math.trunc(requestedOffset)
        : 0
  })
}
