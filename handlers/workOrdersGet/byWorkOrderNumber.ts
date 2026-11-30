import type { Request, Response } from 'express'

import { getWorkOrderByWorkOrderNumber } from '../../database/getWorkOrder.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'

export default async function handler(
  request: Request<{ workOrderNumber: string }>,
  response: Response
): Promise<void> {
  const workOrder = await getWorkOrderByWorkOrderNumber(
    request.params.workOrderNumber
  )

  if (workOrder === undefined) {
    response.redirect(
      `${getConfigProperty(
        'reverseProxy.urlPrefix'
      )}/work-orders/?error=workOrderNumberNotFound`
    )
    return
  }

  response.redirect(
    `${getConfigProperty(
      'reverseProxy.urlPrefix'
    )}/work-orders/${workOrder.workOrderId.toString()}`
  )
}
