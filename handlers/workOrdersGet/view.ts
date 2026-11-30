import type { Request, Response } from 'express'

import getWorkOrder from '../../database/getWorkOrder.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'
import { i18next } from '../../helpers/i18n.helpers.js'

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

  response.render('work-orders/view', {
    headTitle: i18next.t('workOrders.workOrderTitle', {
      number: workOrder.workOrderNumber,

      lng: response.locals.lng
    }),
    workOrder
  })
}
