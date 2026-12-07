import type { DatabaseSync } from 'node:sqlite'

import getObjectDifference from '@cityssm/object-difference'

import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'
import { startMsGraphCalendarTask } from '../integrations/msGraphCalendar/taskStart.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'

export type UpdateForm = {
  contractId: number | string
  serviceTypeId: number | string

  contractServiceDetails?: string
}

export default function updateContractServiceType(
  updateForm: UpdateForm,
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
            ContractServiceTypes
          WHERE
            contractId = ?
            AND serviceTypeId = ?
            AND recordDelete_timeMillis IS NULL
        `)
        .get(updateForm.contractId, updateForm.serviceTypeId)
    : undefined

  const info = database
    .prepare(/* sql */ `
      UPDATE ContractServiceTypes
      SET
        contractServiceDetails = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        contractId = ?
        AND serviceTypeId = ?
        AND recordDelete_timeMillis IS NULL
    `)
    .run(
      updateForm.contractServiceDetails ?? '',
      user.username,
      Date.now(),
      updateForm.contractId,
      updateForm.serviceTypeId
    )

  if (isAuditLoggingEnabled && info.changes > 0) {
    const recordAfter = database
      .prepare(/* sql */ `
        SELECT
          *
        FROM
          ContractServiceTypes
        WHERE
          contractId = ?
          AND serviceTypeId = ?
      `)
      .get(updateForm.contractId, updateForm.serviceTypeId)

    const differences = getObjectDifference(recordBefore, recordAfter)

    if (differences.length > 0) {
      createAuditLogEntries(
        {
          mainRecordId: updateForm.contractId,
          mainRecordType: 'contract',
          recordIndex: updateForm.serviceTypeId,
          updateTable: 'ContractServiceTypes'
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

  startMsGraphCalendarTask()

  return info.changes > 0
}
