import type { DatabaseSync } from 'node:sqlite'

import { dateToInteger } from '@cityssm/utils-datetime'

import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'
import { startMsGraphCalendarTask } from '../integrations/msGraphCalendar/taskStart.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'

export default function deleteContract(
  contractId: number | string,
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  const database = connectedDatabase ?? getDatabaseConnection()

  /*
   * Ensure no active work orders reference the contract
   */

  const currentDateInteger = dateToInteger(new Date())

  const activeWorkOrder = database
    .prepare(/* sql */ `
      SELECT
        workOrderId
      FROM
        WorkOrders
      WHERE
        recordDelete_timeMillis IS NULL
        AND workOrderId IN (
          SELECT
            workOrderId
          FROM
            WorkOrderContracts
          WHERE
            contractId = ?
            AND recordDelete_timeMillis IS NULL
        )
        AND (
          workOrderCloseDate IS NULL
          OR workOrderCloseDate >= ?
        )
    `)
    .get(contractId, currentDateInteger) as { workOrderId: number } | undefined

  if (activeWorkOrder !== undefined) {
    if (connectedDatabase === undefined) {
      database.close()
    }

    return false
  }

  /*
   * Delete the contract
   */

  const recordBefore = isAuditLoggingEnabled
    ? database
        .prepare(/* sql */ `
          SELECT
            *
          FROM
            Contracts
          WHERE
            contractId = ?
            AND recordDelete_timeMillis IS NULL
        `)
        .get(contractId)
    : undefined

  const rightNowMillis = Date.now()

  for (const tableName of ['Contracts', 'ContractFields', 'ContractComments']) {
    database
      .prepare(/* sql */ `
        UPDATE ${tableName}
        SET
          recordDelete_username = ?,
          recordDelete_timeMillis = ?
        WHERE
          contractId = ?
          AND recordDelete_timeMillis IS NULL
      `)
      .run(user.username, rightNowMillis, contractId)
  }

  if (isAuditLoggingEnabled) {
    createAuditLogEntries(
      {
        mainRecordId: contractId,
        mainRecordType: 'contract',
        updateTable: 'Contracts'
      },
      [
        {
          property: '*',
          type: 'deleted',

          from: recordBefore,
          to: undefined
        }
      ],
      user,
      database
    )
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  startMsGraphCalendarTask()

  return true
}
