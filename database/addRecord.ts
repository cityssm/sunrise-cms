import type { DatabaseSync } from 'node:sqlite'

import { clearCacheByTableName } from '../helpers/cache.helpers.js'
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'
import { getAuditableRecords } from './getAuditableRecords.js'

type RecordTable =
  | 'BurialSiteStatuses'
  | 'PaymentTypes'
  | 'WorkOrderMilestoneTypes'
  | 'WorkOrderStatuses'
  | 'WorkOrderTypes'

const recordNameColumns = new Map<RecordTable, string>([
  ['BurialSiteStatuses', 'burialSiteStatus'],
  ['PaymentTypes', 'paymentType'],
  ['WorkOrderMilestoneTypes', 'workOrderMilestoneType'],
  ['WorkOrderStatuses', 'workOrderStatus'],
  ['WorkOrderTypes', 'workOrderType']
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
    'WorkOrderStatuses',
    { mainRecordType: 'workOrderStatus', recordIdColumn: 'workOrderStatusId' }
  ],
  [
    'WorkOrderTypes',
    { mainRecordType: 'workOrderType', recordIdColumn: 'workOrderTypeId' }
  ]
])

function addRecord(
  record: {
    recordName: string
    recordTable: RecordTable

    orderNumber: number | string
  },
  user: User,
  connectedDatabase?: DatabaseSync
): number {
  const database = connectedDatabase ?? getDatabaseConnection()

  const rightNowMillis = Date.now()

  const result = database
    .prepare(/* sql */ `
      INSERT INTO
        ${record.recordTable} (
          ${recordNameColumns.get(record.recordTable)},
          orderNumber,
          recordCreate_username,
          recordCreate_timeMillis,
          recordUpdate_username,
          recordUpdate_timeMillis
        )
      VALUES
        (?, ?, ?, ?, ?, ?)
    `)
    .run(
      record.recordName,
      record.orderNumber === '' ? -1 : record.orderNumber,
      user.username,
      rightNowMillis,
      user.username,
      rightNowMillis
    )

  const recordId = result.lastInsertRowid as number

  if (isAuditLoggingEnabled) {
    const auditInfo = recordAuditInfo.get(record.recordTable)

    if (auditInfo !== undefined) {
      const recordAfter = getAuditableRecords(
        record.recordTable,
        recordId,
        database
      )

      createAuditLogEntries(
        {
          mainRecordId: recordId,
          mainRecordType: auditInfo.mainRecordType,
          updateTable: record.recordTable
        },
        [
          {
            property: '*',
            type: 'created',

            from: undefined,
            to: recordAfter
          }
        ],
        user,
        database
      )
    }
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  clearCacheByTableName(record.recordTable)

  return recordId
}

export function addBurialSiteStatus(
  burialSiteStatus: string,
  orderNumber: number | string,
  user: User,
  connectedDatabase?: DatabaseSync
): number {
  return addRecord(
    {
      recordName: burialSiteStatus,
      recordTable: 'BurialSiteStatuses',

      orderNumber
    },
    user,
    connectedDatabase
  )
}

export function addWorkOrderMilestoneType(
  workOrderMilestoneType: string,
  orderNumber: number | string,
  user: User,
  connectedDatabase?: DatabaseSync
): number {
  return addRecord(
    {
      recordName: workOrderMilestoneType,
      recordTable: 'WorkOrderMilestoneTypes',

      orderNumber
    },
    user,
    connectedDatabase
  )
}

export function addPaymentType(
  paymentType: string,
  orderNumber: number | string,
  user: User,
  connectedDatabase?: DatabaseSync
): number {
  return addRecord(
    {
      recordName: paymentType,
      recordTable: 'PaymentTypes',

      orderNumber
    },
    user,
    connectedDatabase
  )
}

export function addWorkOrderType(
  workOrderType: string,
  orderNumber: number | string,
  user: User,
  connectedDatabase?: DatabaseSync
): number {
  return addRecord(
    {
      recordName: workOrderType,
      recordTable: 'WorkOrderTypes',

      orderNumber
    },
    user,
    connectedDatabase
  )
}

export function addWorkOrderStatus(
  workOrderStatus: string,
  orderNumber: number | string,
  workOrderStatusIconClass: string,
  workOrderStatusColor: string,
  user: User,
  connectedDatabase?: DatabaseSync
): number {
  const database = connectedDatabase ?? getDatabaseConnection()
  const rightNowMillis = Date.now()

  const result = database
    .prepare(/* sql */ `
      INSERT INTO
        WorkOrderStatuses (
          workOrderStatus,
          workOrderStatusIconClass,
          workOrderStatusColor,
          orderNumber,
          recordCreate_username,
          recordCreate_timeMillis,
          recordUpdate_username,
          recordUpdate_timeMillis
        )
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      workOrderStatus,
      workOrderStatusIconClass,
      workOrderStatusColor,
      orderNumber === '' ? -1 : orderNumber,
      user.username,
      rightNowMillis,
      user.username,
      rightNowMillis
    )

  const recordId = result.lastInsertRowid as number

  if (isAuditLoggingEnabled) {
    const recordAfter = getAuditableRecords('WorkOrderStatuses', recordId, database)

    createAuditLogEntries(
      {
        mainRecordId: recordId,
        mainRecordType: 'workOrderStatus',
        updateTable: 'WorkOrderStatuses'
      },
      [
        {
          property: '*',
          type: 'created',

          from: undefined,
          to: recordAfter
        }
      ],
      user,
      database
    )
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  clearCacheByTableName('WorkOrderStatuses')

  return recordId
}
