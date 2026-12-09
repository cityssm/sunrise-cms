import type { DatabaseSync } from 'node:sqlite'

import getObjectDifference from '@cityssm/object-difference'

import { clearCacheByTableName } from '../helpers/cache.helpers.js'
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'

type RecordTable =
  | 'BurialSiteStatuses'
  | 'PaymentTypes'
  | 'WorkOrderMilestoneTypes'
  | 'WorkOrderStatuses'
  | 'WorkOrderTypes'

const recordNameIdColumns = new Map<RecordTable, string[]>([
  ['BurialSiteStatuses', ['burialSiteStatus', 'burialSiteStatusId']],
  ['PaymentTypes', ['paymentType', 'paymentTypeId']],
  [
    'WorkOrderMilestoneTypes',
    ['workOrderMilestoneType', 'workOrderMilestoneTypeId']
  ],
  ['WorkOrderStatuses', ['workOrderStatus', 'workOrderStatusId']],
  ['WorkOrderTypes', ['workOrderType', 'workOrderTypeId']]
])

const recordAuditInfo = new Map<
  RecordTable,
  {
    mainRecordType:
      | 'burialSiteStatus'
      | 'paymentType'
      | 'workOrderMilestoneType'
      | 'workOrderStatus'
      | 'workOrderType'
    recordIdColumn: string
  }
>([
  [
    'BurialSiteStatuses',
    { mainRecordType: 'burialSiteStatus', recordIdColumn: 'burialSiteStatusId' }
  ],
  [
    'PaymentTypes',
    { mainRecordType: 'paymentType', recordIdColumn: 'paymentTypeId' }
  ],
  [
    'WorkOrderMilestoneTypes',
    {
      mainRecordType: 'workOrderMilestoneType',
      recordIdColumn: 'workOrderMilestoneTypeId'
    }
  ],
  [
    'WorkOrderTypes',
    { mainRecordType: 'workOrderType', recordIdColumn: 'workOrderTypeId' }
  ]
])

function updateRecord(
  record: {
    recordId: number | string
    recordName: string
    recordTable: RecordTable
  },
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  const database = connectedDatabase ?? getDatabaseConnection()

  const columnNames = recordNameIdColumns.get(record.recordTable)

  if (columnNames === undefined) {
    throw new Error(`Invalid record table: ${record.recordTable}`)
  }

  const auditInfo = recordAuditInfo.get(record.recordTable)

  const recordBefore =
    isAuditLoggingEnabled && auditInfo !== undefined
      ? database
          .prepare(/* sql */ `
            SELECT
              *
            FROM
              ${record.recordTable}
            WHERE
              ${auditInfo.recordIdColumn} = ?
              AND recordDelete_timeMillis IS NULL
          `)
          .get(record.recordId)
      : undefined

  const result = database
    .prepare(/* sql */ `
      UPDATE ${record.recordTable}
      SET
        ${columnNames[0]} = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND ${columnNames[1]} = ?
    `)
    .run(record.recordName, user.username, Date.now(), record.recordId)

  if (isAuditLoggingEnabled && auditInfo !== undefined && result.changes > 0) {
    const recordAfter = database
      .prepare(/* sql */ `
        SELECT
          *
        FROM
          ${record.recordTable}
        WHERE
          ${auditInfo.recordIdColumn} = ?
      `)
      .get(record.recordId)

    const differences = getObjectDifference(recordBefore, recordAfter)

    if (differences.length > 0) {
      createAuditLogEntries(
        {
          mainRecordId: record.recordId,
          mainRecordType: auditInfo.mainRecordType,
          updateTable: record.recordTable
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

  clearCacheByTableName(record.recordTable)

  return result.changes > 0
}

export function updateBurialSiteStatus(
  burialSiteStatusId: number | string,
  burialSiteStatus: string,
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  return updateRecord(
    {
      recordId: burialSiteStatusId,
      recordName: burialSiteStatus,
      recordTable: 'BurialSiteStatuses'
    },
    user,
    connectedDatabase
  )
}

export function updateWorkOrderMilestoneType(
  workOrderMilestoneTypeId: number | string,
  workOrderMilestoneType: string,
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  return updateRecord(
    {
      recordId: workOrderMilestoneTypeId,
      recordName: workOrderMilestoneType,
      recordTable: 'WorkOrderMilestoneTypes'
    },
    user,
    connectedDatabase
  )
}

export function updatePaymentType(
  paymentTypeId: number | string,
  paymentType: string,
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  return updateRecord(
    {
      recordId: paymentTypeId,
      recordName: paymentType,
      recordTable: 'PaymentTypes'
    },
    user,
    connectedDatabase
  )
}

export function updateWorkOrderStatus(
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

export function updateWorkOrderType(
  workOrderTypeId: number | string,
  workOrderType: string,
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  return updateRecord(
    {
      recordId: workOrderTypeId,
      recordName: workOrderType,
      recordTable: 'WorkOrderTypes'
    },
    user,
    connectedDatabase
  )
}
