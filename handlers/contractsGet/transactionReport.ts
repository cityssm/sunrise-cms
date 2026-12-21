import type { Request, Response } from 'express'

import { getCachedPaymentTypes } from '../../helpers/cache/paymentTypes.cache.js'
import { i18next } from '../../helpers/i18n.helpers.js'

export default function handler(request: Request, response: Response): void {
  response.render('contracts/transaction-report', {
    headTitle: i18next.t('contracts.transactionReport', {
      lng: response.locals.lng
    }),

    paymentTypes: getCachedPaymentTypes()
  })
}
