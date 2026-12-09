import type { Request, Response } from 'express'

import { addWorkOrderStatus } from '../../database/addRecord.js'
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js'
import type { WorkOrderStatus } from '../../types/record.types.js'

export type DoAddWorkOrderStatusResponse = {
  workOrderStatuses: WorkOrderStatus[]
  workOrderStatusId: number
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
      orderNumber?: number | string
      workOrderStatusColor?: string
      workOrderStatusIconClass?: string
      workOrderStatus: string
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
