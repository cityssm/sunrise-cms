import { dateToString } from '@cityssm/utils-datetime'
import type { Request, Response } from 'express'

import { getCachedCemeteries } from '../../helpers/cache/cemeteries.cache.js'
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js'
import { i18next } from '../../helpers/i18n.helpers.js'

export default function handler(request: Request, response: Response): void {
  const cemeteries = getCachedCemeteries()

  response.render('work-orders/workday', {
    headTitle: i18next.t('workOrders.workdayReport', {
      lng: response.locals.lng
    }),

    cemeteries,
    workOrderStatuses: getCachedWorkOrderStatuses(),

    workdayDateString:
      request.query.workdayDateString ?? dateToString(new Date())
  })
}
