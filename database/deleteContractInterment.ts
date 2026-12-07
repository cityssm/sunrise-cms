import type { DatabaseSync } from 'node:sqlite'

import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'
import { startMsGraphCalendarTask } from '../integrations/msGraphCalendar/taskStart.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'

export default function deleteContractInterment(
  contractId: number | string,
  intermentNumber: number | string,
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
            ContractInterments
          WHERE
            contractId = ?
            AND intermentNumber = ?
        `)
        .get(contractId, intermentNumber)
    : undefined

  const result = database
    .prepare(/* sql */ `
      UPDATE ContractInterments
      SET
        recordDelete_username = ?,
        recordDelete_timeMillis = ?
      WHERE
        contractId = ?
        AND intermentNumber = ?
    `)
    .run(user.username, Date.now(), contractId, intermentNumber)

  if (isAuditLoggingEnabled && result.changes > 0) {
    createAuditLogEntries(
      {
        mainRecordId: contractId,
        mainRecordType: 'contract',
        recordIndex: intermentNumber,
        updateTable: 'ContractInterments'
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

  return result.changes > 0
}
