import type { Request, Response } from 'express'

import getWorkOrder from '../../database/getWorkOrder.js'
import { getCachedBurialSiteStatuses } from '../../helpers/cache/burialSiteStatuses.cache.js'
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js'
import { getCachedWorkOrderMilestoneTypes } from '../../helpers/cache/workOrderMilestoneTypes.cache.js'
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js'
import { getCachedWorkOrderTypes } from '../../helpers/cache/workOrderTypes.cache.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'
import { i18next } from '../../helpers/i18n.helpers.js'
import { getWorkOrderWorkDayRanges } from '../../helpers/settings.helpers.js'
import {
  getUpcomingStatHolidays,
  getWorkOrderStatHolidaySettings
} from '../../helpers/statHolidays.helpers.js'

export default async function handler(
  request: Request<{ workOrderId: string }>,
  response: Response
): Promise<void> {
  const workOrder = await getWorkOrder(request.params.workOrderId, {
    includeBurialSites: true,
    includeComments: true,
    includeMilestones: true
  })

  if (workOrder === undefined) {
    response.redirect(
      `${getConfigProperty(
        'reverseProxy.urlPrefix'
      )}/work-orders/?error=workOrderIdNotFound`
    )
    return
  }

  if (workOrder.workOrderCloseDate !== null) {
    response.redirect(
      `${getConfigProperty(
        'reverseProxy.urlPrefix'
      )}/work-orders/${workOrder.workOrderId.toString()}/?error=workOrderIsClosed`
    )
    return
  }

  const workOrderTypes = getCachedWorkOrderTypes()
  const workOrderStatuses = getCachedWorkOrderStatuses()

  const workOrderMilestoneTypes = getCachedWorkOrderMilestoneTypes()

  const burialSiteStatuses = getCachedBurialSiteStatuses()
  const commentTypes = getCachedCommentTypes().filter(
    (commentType) => commentType.canCommentOnWorkOrders
  )

  const workOrderWorkDayRanges = getWorkOrderWorkDayRanges()
  const workOrderStatHolidayDateStrings = getUpcomingStatHolidays(
    getWorkOrderStatHolidaySettings()
  ).map((holiday) => holiday.dateString)

  response.render('work-orders/edit', {
    headTitle: i18next.t('workOrders.workOrderTitle', {
      number: workOrder.workOrderNumber,

      lng: response.locals.lng
    }),

    workOrder,

    burialSiteStatuses,
    commentTypes,
    isCreate: false,
    workOrderMilestoneTypes,
    workOrderStatuses,
    workOrderTypes,
    workOrderWorkDayRanges,
    workOrderStatHolidayDateStrings
  })
}
