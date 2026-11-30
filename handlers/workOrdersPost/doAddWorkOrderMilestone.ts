import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import type { Request, Response } from 'express'

import addWorkOrderMilestone, {
  type AddWorkOrderMilestoneForm
} from '../../database/addWorkOrderMilestone.js'
import getWorkOrderMilestones from '../../database/getWorkOrderMilestones.js'
import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'
import type { WorkOrderMilestone } from '../../types/record.types.js'

const debug = debuglog(
  `${DEBUG_NAMESPACE}:handlers:workOrders:doAddWorkOrderMilestone`
)

export type DoAddWorkOrderMilestoneResponse =
  | { errorMessage: string; success: false }
  | {
      success: true
      workOrderMilestoneId: number
      workOrderMilestones: WorkOrderMilestone[]
    }

export default async function handler(
  request: Request<unknown, unknown, AddWorkOrderMilestoneForm>,
  response: Response<DoAddWorkOrderMilestoneResponse>
): Promise<void> {
  let database: DatabaseSync | undefined

  try {
    database = getDatabaseConnection()

    const workOrderMilestoneId = addWorkOrderMilestone(
      request.body,
      request.session.user as User,
      database
    )

    const workOrderMilestones = getWorkOrderMilestones(
      {
        workOrderId: request.body.workOrderId
      },
      {
        orderBy: 'completion'
      },
      database
    )

    response.json({
      success: true,
      workOrderMilestoneId,
      workOrderMilestones
    })
  } catch (error) {
    debug(JSON.stringify(error, undefined, 2))

    response
      .status(500)
      .json({ errorMessage: 'Database error', success: false })
  } finally {
    database?.close()
  }
}
