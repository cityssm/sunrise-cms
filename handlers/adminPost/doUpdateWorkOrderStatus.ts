import type { Request, Response } from 'express'

import { updateWorkOrderStatus } from '../../database/updateRecord.js'
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js'
import type { WorkOrderStatus } from '../../types/record.types.js'

export type DoUpdateWorkOrderStatusResponse = {
  success: boolean
  workOrderStatuses: WorkOrderStatus[]
}

function sanitizeWorkOrderStatusIconClass(
  workOrderStatusIconClass: string | undefined
): string {
  const iconClass = (workOrderStatusIconClass ?? '').trim()
  return iconClass === '' ? 'fa-circle' : iconClass
}

function sanitizeWorkOrderStatusColor(
  workOrderStatusColor: string | undefined
): string {
  const color = (workOrderStatusColor ?? '').trim().replace(/^#/, '')
  return /^[a-fA-F0-9]{6}$/.test(color) ? color : '000000'
}

export default function handler(
  request: Request<
    unknown,
    unknown,
    {
      workOrderStatus: string
      workOrderStatusColor?: string
      workOrderStatusIconClass?: string
      workOrderStatusId: string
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
