import type { Request, Response } from 'express'

import updateWorkOrderStatus from '../../database/updateWorkOrderStatus.js'
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js'
import {
  sanitizeWorkOrderStatusColor,
  sanitizeWorkOrderStatusIconClass
} from '../../helpers/sanitizers.helpers.js'
import type { WorkOrderStatus } from '../../types/record.types.js'

export type DoUpdateWorkOrderStatusResponse = {
  success: boolean
  workOrderStatuses: WorkOrderStatus[]
}

export default function handler(
  request: Request<
    unknown,
    unknown,
    {
      workOrderStatusId: string

      workOrderStatus: string
      workOrderStatusColor?: string
      workOrderStatusIconClass?: string
    }
  >,
  response: Response<DoUpdateWorkOrderStatusResponse>
): void {
  const success = updateWorkOrderStatus(
    request.body.workOrderStatusId,
    request.body.workOrderStatus,
    sanitizeWorkOrderStatusIconClass(request.body.workOrderStatusIconClass),
    sanitizeWorkOrderStatusColor(request.body.workOrderStatusColor),
    request.session.user as User
  )

  const workOrderStatuses = getCachedWorkOrderStatuses()

  response.json({
    success,
    workOrderStatuses
  })
}
