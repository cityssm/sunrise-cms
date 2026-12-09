import type { DatabaseSync } from "node:sqlite"

import getObjectDifference from "@cityssm/object-difference"

import { clearCacheByTableName } from "../helpers/cache.helpers.js"
import { isAuditLoggingEnabled } from "../helpers/config.helpers.js"
import { getDatabaseConnection } from "../helpers/database.helpers.js"

import createAuditLogEntries from "./createAuditLogEntries.js"

export default function updateWorkOrderStatus(
  workOrderStatusId: number | string,
  workOrderStatus: string,
  workOrderStatusIconClass: string,
  workOrderStatusColor: string,
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  const database = connectedDatabase ?? getDatabaseConnection()

  const recordBefore = isAuditLoggingEnabled
    ? database
        .prepare(/* sql */ `
          SELECT
            *
          FROM
            WorkOrderStatuses
          WHERE
            workOrderStatusId = ?
            AND recordDelete_timeMillis IS NULL
        `)
        .get(workOrderStatusId)
    : undefined

  const result = database
    .prepare(/* sql */ `
      UPDATE WorkOrderStatuses
      SET
        workOrderStatus = ?,
        workOrderStatusIconClass = ?,
        workOrderStatusColor = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND workOrderStatusId = ?
    `)
    .run(
      workOrderStatus,
      workOrderStatusIconClass,
      workOrderStatusColor,
      user.username,
      Date.now(),
      workOrderStatusId
    )

  if (isAuditLoggingEnabled && result.changes > 0) {
    const recordAfter = database
      .prepare(/* sql */ `
        SELECT
          *
        FROM
          WorkOrderStatuses
        WHERE
          workOrderStatusId = ?
      `)
      .get(workOrderStatusId)

    const differences = getObjectDifference(recordBefore, recordAfter)

    if (differences.length > 0) {
      createAuditLogEntries(
        {
          mainRecordId: workOrderStatusId,
          mainRecordType: 'workOrderStatus',
          updateTable: 'WorkOrderStatuses'
        },
        differences,
        user,
        database
      )
    }
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  clearCacheByTableName('WorkOrderStatuses')

  return result.changes > 0
}
