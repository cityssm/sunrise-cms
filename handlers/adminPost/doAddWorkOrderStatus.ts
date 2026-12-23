import type { Request, Response } from 'express'

import addWorkOrderStatus from '../../database/addWorkOrderStatus.js'
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js'
import {
  sanitizeWorkOrderStatusColor,
  sanitizeWorkOrderStatusIconClass
} from '../../helpers/sanitizers.helpers.js'
import type { WorkOrderStatus } from '../../types/record.types.js'

export type DoAddWorkOrderStatusResponse = {
  workOrderStatuses: WorkOrderStatus[]
  workOrderStatusId: number
}

export default function handler(
  request: Request<
    unknown,
    unknown,
    {
      workOrderStatus: string
      workOrderStatusColor?: string
      workOrderStatusIconClass?: string

      orderNumber?: number | string
    }
  >,
  response: Response<DoAddWorkOrderStatusResponse>
): void {
  const workOrderStatusId = addWorkOrderStatus(
    request.body.workOrderStatus,
    request.body.orderNumber ?? -1,
    sanitizeWorkOrderStatusIconClass(request.body.workOrderStatusIconClass),
    sanitizeWorkOrderStatusColor(request.body.workOrderStatusColor),
    request.session.user as User
  )

  const workOrderStatuses = getCachedWorkOrderStatuses()

  response.json({
    workOrderStatuses,
    workOrderStatusId
  })
}
