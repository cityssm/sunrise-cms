import addFee from '../../database/addFee.js'
import addFeeCategory from '../../database/addFeeCategory.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'

let feeCategoryId = 0

const feeCache = new Map<string, number>()

export function getFeeIdByFeeDescription(
  feeDescription: string,
  user: User
): number {
  if (feeCache.keys.length === 0) {
    const database = getDatabaseConnection(true)

    const records = database
      .prepare(
        `select feeId, feeCategoryId, feeDescription
          from Fees
          where feeDescription like 'CMPP_FEE_%'`
      )
      .all() as Array<{
      feeId: number

      feeCategoryId: number
      feeDescription: string
    }>

    for (const record of records) {
      if (feeCategoryId === 0) {
        // eslint-disable-next-line unicorn/no-top-level-assignment-in-function
        feeCategoryId = record.feeCategoryId
      }

      feeCache.set(record.feeDescription, record.feeId)
    }

    database.close()
  }

  let feeId = feeCache.get(feeDescription)

  if (feeId === undefined) {
    if (feeCategoryId === 0) {
      feeCategoryId = addFeeCategory(
        {
          feeCategory: 'Legacy Fees'
        },
        user
      )
    }

    feeId = addFee(
      {
        feeName: feeDescription.slice(9),

        feeAccount: '',
        feeCategoryId,
        feeDescription,

        burialSiteTypeId: '',
        contractTypeId: ''
      },
      user
    )

    feeCache.set(feeDescription, feeId)
  }

  return feeId
}
