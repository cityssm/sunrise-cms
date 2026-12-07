import type { DatabaseSync } from 'node:sqlite'

import getObjectDifference from '@cityssm/object-difference'
import {
  type DateString,
  type TimeString,
  dateStringToInteger,
  timeStringToInteger
} from '@cityssm/utils-datetime'

import { getDatabaseConnection } from '../helpers/database.helpers.js'
import { startMsGraphCalendarTask } from '../integrations/msGraphCalendar/taskStart.helpers.js'

import addOrUpdateContractField from './addOrUpdateContractField.js'
import createAuditLogEntries from './createAuditLogEntries.js'
import deleteContractField from './deleteContractField.js'
import {
  getAuditableContractFieldRecords,
  getAuditableContractRecord
} from './getAuditableRecords.js'

export type UpdateContractForm = {
  contractId: number | string

  burialSiteId: number | string
  contractTypeId: number | string

  contractEndDateString?: '' | DateString
  contractStartDateString: DateString

  funeralHomeId?: number | string

  committalTypeId?: number | string
  directionOfArrival?: string
  funeralDateString?: '' | DateString
  funeralDirectorName: string
  funeralTimeString?: '' | TimeString

  purchaserName?: string

  purchaserAddress1?: string
  purchaserAddress2?: string
  purchaserCity?: string
  purchaserCountry?: string
  purchaserPostalCode?: string
  purchaserProvince?: string

  purchaserEmail?: string
  purchaserPhoneNumber?: string
  purchaserRelationship?: string

  [fieldValue_contractTypeFieldId: `fieldValue_${string}`]: unknown
  contractTypeFieldIds?: string
}

export default function updateContract(
  updateForm: UpdateContractForm,
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  const database = connectedDatabase ?? getDatabaseConnection()

  const recordBefore = getAuditableContractRecord(
    updateForm.contractId,
    database
  )

  const result = database
    .prepare(/* sql */ `
      UPDATE Contracts
      SET
        contractTypeId = ?,
        burialSiteId = ?,
        contractStartDate = ?,
        contractEndDate = ?,
        funeralHomeId = ?,
        funeralDirectorName = ?,
        funeralDate = ?,
        funeralTime = ?,
        directionOfArrival = ?,
        committalTypeId = ?,
        purchaserName = ?,
        purchaserAddress1 = ?,
        purchaserAddress2 = ?,
        purchaserCity = ?,
        purchaserProvince = ?,
        purchaserCountry = ?,
        purchaserPostalCode = ?,
        purchaserPhoneNumber = ?,
        purchaserEmail = ?,
        purchaserRelationship = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        contractId = ?
        AND recordDelete_timeMillis IS NULL
    `)
    .run(
      updateForm.contractTypeId,
      updateForm.burialSiteId === '' ? null : updateForm.burialSiteId,

      dateStringToInteger(updateForm.contractStartDateString),
      updateForm.contractEndDateString === undefined ||
        updateForm.contractEndDateString === ''
        ? null
        : dateStringToInteger(updateForm.contractEndDateString),

      updateForm.funeralHomeId === undefined || updateForm.funeralHomeId === ''
        ? null
        : updateForm.funeralHomeId,

      updateForm.funeralDirectorName,

      updateForm.funeralDateString === undefined ||
        updateForm.funeralDateString === ''
        ? null
        : dateStringToInteger(updateForm.funeralDateString),

      updateForm.funeralTimeString === undefined ||
        updateForm.funeralTimeString === ''
        ? null
        : timeStringToInteger(updateForm.funeralTimeString),

      updateForm.directionOfArrival ?? '',

      updateForm.committalTypeId === undefined ||
        updateForm.committalTypeId === ''
        ? null
        : updateForm.committalTypeId,

      updateForm.purchaserName ?? '',
      updateForm.purchaserAddress1 ?? '',
      updateForm.purchaserAddress2 ?? '',
      updateForm.purchaserCity ?? '',
      updateForm.purchaserProvince ?? '',
      updateForm.purchaserCountry ?? '',
      updateForm.purchaserPostalCode?.toUpperCase() ?? '',
      updateForm.purchaserPhoneNumber ?? '',
      updateForm.purchaserEmail ?? '',
      updateForm.purchaserRelationship ?? '',

      user.username,
      Date.now(),
      updateForm.contractId
    )

  if (result.changes > 0) {
    const contractTypeFieldIds = (updateForm.contractTypeFieldIds ?? '').split(
      ','
    )

    const fieldsBefore = getAuditableContractFieldRecords(
      updateForm.contractId,
      database
    )

    for (const contractTypeFieldId of contractTypeFieldIds) {
      const fieldValue = updateForm[
        `fieldValue_${contractTypeFieldId}`
      ] as string

      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if ((fieldValue ?? '') === '') {
        deleteContractField(
          updateForm.contractId,
          contractTypeFieldId,
          user,
          database
        )
      } else {
        addOrUpdateContractField(
          {
            contractId: updateForm.contractId,
            contractTypeFieldId,
            fieldValue
          },
          user,
          database
        )
      }
    }

    const fieldsAfter = getAuditableContractFieldRecords(
      updateForm.contractId,
      database
    )

    const fieldDifferences = getObjectDifference(fieldsBefore, fieldsAfter)

    createAuditLogEntries(
      {
        mainRecordId: updateForm.contractId,
        mainRecordType: 'contract',
        updateTable: 'ContractFields'
      },
      fieldDifferences,
      user,
      database
    )

    const recordAfter = getAuditableContractRecord(
      updateForm.contractId,
      database
    )

    const differences = getObjectDifference(recordBefore, recordAfter)

    createAuditLogEntries(
      {
        mainRecordId: updateForm.contractId,
        mainRecordType: 'contract',
        updateTable: 'Contracts'
      },
      differences,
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
