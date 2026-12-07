import type { DatabaseSync } from 'node:sqlite'

import getObjectDifference from '@cityssm/object-difference'

import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'
import { datePartsToInteger } from '../helpers/partialDate.helpers.js'
import { startMsGraphCalendarTask } from '../integrations/msGraphCalendar/taskStart.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'

export type UpdateForm = {
  contractId: number | string
  intermentNumber: number | string

  deceasedName: string

  deceasedAddress1: string
  deceasedAddress2: string
  deceasedCity: string
  deceasedCountry?: string
  deceasedPostalCode: string
  deceasedProvince: string

  birthDay: number | string
  birthMonth: number | string
  birthYear: number | string

  birthPlace: string

  deathDay: number | string
  deathMonth: number | string
  deathYear: number | string

  deathPlace: string

  deathAge: string
  deathAgePeriod: string

  intermentContainerTypeId: number | string
  intermentDepthId: number | string

  findagraveMemorialId: number | string
}

export default function updateContractInterment(
  contractForm: UpdateForm,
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
            AND recordDelete_timeMillis IS NULL
        `)
        .get(contractForm.contractId, contractForm.intermentNumber)
    : undefined

  const results = database
    .prepare(/* sql */ `
      UPDATE ContractInterments
      SET
        deceasedName = ?,
        deceasedAddress1 = ?,
        deceasedAddress2 = ?,
        deceasedCity = ?,
        deceasedProvince = ?,
        deceasedCountry = ?,
        deceasedPostalCode = ?,
        birthDate = ?,
        birthPlace = ?,
        deathDate = ?,
        deathPlace = ?,
        deathAge = ?,
        deathAgePeriod = ?,
        intermentContainerTypeId = ?,
        intermentDepthId = ?,
        findagraveMemorialId = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND contractId = ?
        AND intermentNumber = ?
    `)
    .run(
      contractForm.deceasedName,
      contractForm.deceasedAddress1,
      contractForm.deceasedAddress2,
      contractForm.deceasedCity,
      contractForm.deceasedProvince,
      contractForm.deceasedCountry ?? '',
      contractForm.deceasedPostalCode.toUpperCase(),

      datePartsToInteger(
        contractForm.birthYear,
        contractForm.birthMonth,
        contractForm.birthDay
      ) ?? null,

      contractForm.birthPlace,
      datePartsToInteger(
        contractForm.deathYear,
        contractForm.deathMonth,
        contractForm.deathDay
      ) ?? null,

      contractForm.deathPlace,
      contractForm.deathAge,
      contractForm.deathAgePeriod,
      contractForm.intermentContainerTypeId === ''
        ? null
        : contractForm.intermentContainerTypeId,
      contractForm.intermentDepthId === ''
        ? null
        : contractForm.intermentDepthId,
      contractForm.findagraveMemorialId === ''
        ? null
        : contractForm.findagraveMemorialId,
      user.username,
      Date.now(),
      contractForm.contractId,
      contractForm.intermentNumber
    )

  if (isAuditLoggingEnabled && results.changes > 0) {
    const recordAfter = database
      .prepare(/* sql */ `
        SELECT
          *
        FROM
          ContractInterments
        WHERE
          contractId = ?
          AND intermentNumber = ?
      `)
      .get(contractForm.contractId, contractForm.intermentNumber)

    const differences = getObjectDifference(recordBefore, recordAfter)

    if (differences.length > 0) {
      createAuditLogEntries(
        {
          mainRecordId: contractForm.contractId,
          mainRecordType: 'contract',
          recordIndex: contractForm.intermentNumber,
          updateTable: 'ContractInterments'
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

  return results.changes > 0
}
