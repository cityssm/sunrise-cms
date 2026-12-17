import type { DatabaseSync } from 'node:sqlite'

import {
  type CacheTableNames,
  cacheTableNames,
  clearCacheByTableName
} from '../helpers/cache.helpers.js'
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'
import { startSyncDataToPortalTask } from '../integrations/portal/taskStart.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'

type RecordTable =
  | 'BurialSiteAttachments'
  | 'BurialSiteComments'
  | 'BurialSiteStatuses'
  | 'BurialSiteTypeFields'
  | 'BurialSiteTypes'
  | 'CommittalTypes'
  | 'CommentTypes'
  | 'ContractAttachments'
  | 'ContractComments'
  | 'ContractTypeFields'
  | 'ContractTypes'
  | 'FeeCategories'
  | 'Fees'
  | 'FuneralHomeComments'
  | 'IntermentContainerTypes'
  | 'IntermentDepths'
  | 'PaymentTypes'
  | 'WorkOrderComments'
  | 'WorkOrderMilestones'
  | 'WorkOrderMilestoneTypes'
  | 'WorkOrders'
  | 'WorkOrderStatuses'
  | 'WorkOrderTypes'

const recordIdColumns = new Map<RecordTable, string>([
  ['BurialSiteAttachments', 'burialSiteAttachmentId'],
  ['BurialSiteComments', 'burialSiteCommentId'],
  ['BurialSiteStatuses', 'burialSiteStatusId'],
  ['BurialSiteTypeFields', 'burialSiteTypeFieldId'],
  ['BurialSiteTypes', 'burialSiteTypeId'],
  ['CommittalTypes', 'committalTypeId'],
  ['CommentTypes', 'commentTypeId'],
  ['ContractAttachments', 'contractAttachmentId'],
  ['ContractComments', 'contractCommentId'],
  ['ContractTypeFields', 'contractTypeFieldId'],
  ['ContractTypes', 'contractTypeId'],
  ['FeeCategories', 'feeCategoryId'],
  ['Fees', 'feeId'],
  ['FuneralHomeComments', 'funeralHomeCommentId'],
  ['IntermentContainerTypes', 'intermentContainerTypeId'],
  ['IntermentDepths', 'intermentDepthId'],
  ['PaymentTypes', 'paymentTypeId'],
  ['WorkOrderComments', 'workOrderCommentId'],
  ['WorkOrderMilestones', 'workOrderMilestoneId'],
  ['WorkOrderMilestoneTypes', 'workOrderMilestoneTypeId'],
  ['WorkOrders', 'workOrderId'],
  ['WorkOrderStatuses', 'workOrderStatusId'],
  ['WorkOrderTypes', 'workOrderTypeId']
])

const relatedTables = new Map<RecordTable, string[]>([
  ['BurialSiteTypes', ['BurialSiteTypeFields']],
  ['ContractTypes', ['ContractTypePrints', 'ContractTypeFields']],
  [
    'WorkOrders',
    [
      'WorkOrderMilestones',
      'WorkOrderBurialSites',
      'WorkOrderContracts',
      'WorkOrderComments'
    ]
  ]
])

type ConfigRecordTable =
  | 'BurialSiteStatuses'
  | 'BurialSiteTypes'
  | 'CommittalTypes'
  | 'CommentTypes'
  | 'ContractTypes'
  | 'Fees'
  | 'IntermentContainerTypes'
  | 'IntermentDepths'
  | 'PaymentTypes'
  | 'WorkOrderMilestoneTypes'
  | 'WorkOrders'
  | 'WorkOrderTypes'

const configTableAuditInfo = new Map<
  ConfigRecordTable,
  {
    mainRecordType:
      | 'burialSiteStatus'
      | 'burialSiteType'
      | 'committalType'
      | 'commentType'
      | 'contractType'
      | 'fee'
      | 'intermentContainerType'
      | 'intermentDepth'
      | 'paymentType'
      | 'workOrder'
      | 'workOrderMilestoneType'
      | 'workOrderType'
  }
>([
  ['BurialSiteStatuses', { mainRecordType: 'burialSiteStatus' }],
  ['BurialSiteTypes', { mainRecordType: 'burialSiteType' }],
  ['CommittalTypes', { mainRecordType: 'committalType' }],
  ['CommentTypes', { mainRecordType: 'commentType' }],
  ['ContractTypes', { mainRecordType: 'contractType' }],
  ['Fees', { mainRecordType: 'fee' }],
  ['IntermentContainerTypes', { mainRecordType: 'intermentContainerType' }],
  ['IntermentDepths', { mainRecordType: 'intermentDepth' }],
  ['PaymentTypes', { mainRecordType: 'paymentType' }],
  ['WorkOrderMilestoneTypes', { mainRecordType: 'workOrderMilestoneType' }],
  ['WorkOrders', { mainRecordType: 'workOrder' }],
  ['WorkOrderTypes', { mainRecordType: 'workOrderType' }]
])

type ChildRecordTable =
  | 'BurialSiteAttachments'
  | 'BurialSiteComments'
  | 'ContractAttachments'
  | 'ContractComments'
  | 'FuneralHomeComments'
  | 'WorkOrderComments'
  | 'WorkOrderMilestones'

const childTableAuditInfo = new Map<
  ChildRecordTable,
  {
    mainRecordType: 'burialSite' | 'contract' | 'funeralHome' | 'workOrder'
    parentIdColumn: string
  }
>([
  [
    'BurialSiteAttachments',
    { mainRecordType: 'burialSite', parentIdColumn: 'burialSiteId' }
  ],
  [
    'BurialSiteComments',
    { mainRecordType: 'burialSite', parentIdColumn: 'burialSiteId' }
  ],
  [
    'ContractAttachments',
    { mainRecordType: 'contract', parentIdColumn: 'contractId' }
  ],
  [
    'ContractComments',
    { mainRecordType: 'contract', parentIdColumn: 'contractId' }
  ],
  [
    'FuneralHomeComments',
    { mainRecordType: 'funeralHome', parentIdColumn: 'funeralHomeId' }
  ],
  [
    'WorkOrderComments',
    { mainRecordType: 'workOrder', parentIdColumn: 'workOrderId' }
  ],
  [
    'WorkOrderMilestones',
    { mainRecordType: 'workOrder', parentIdColumn: 'workOrderId' }
  ]
])

const portalTableNames = new Set<RecordTable>([
  'BurialSiteTypes',
  'CommittalTypes',
  'ContractTypes',
  'IntermentContainerTypes',
  'IntermentDepths'
])

export function deleteRecord(
  recordTable: RecordTable,
  recordId: number | string,
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  const database = connectedDatabase ?? getDatabaseConnection()

  const rightNowMillis = Date.now()

  const configAuditInfo = configTableAuditInfo.get(
    recordTable as ConfigRecordTable
  )

  const childAuditInfo = childTableAuditInfo.get(
    recordTable as ChildRecordTable
  )

  const recordBefore =
    isAuditLoggingEnabled &&
    (configAuditInfo !== undefined || childAuditInfo !== undefined)
      ? database
          .prepare(/* sql */ `
            SELECT
              *
            FROM
              ${recordTable}
            WHERE
              ${recordIdColumns.get(recordTable)} = ?
              AND recordDelete_timeMillis IS NULL
          `)
          .get(recordId)
      : undefined

  const result = database
    .prepare(/* sql */ `
      UPDATE ${recordTable}
      SET
        recordDelete_username = ?,
        recordDelete_timeMillis = ?
      WHERE
        ${recordIdColumns.get(recordTable)} = ?
        AND recordDelete_timeMillis IS NULL
    `)
    .run(user.username, rightNowMillis, recordId)

  const relatedTablesForRecord = relatedTables.get(recordTable) ?? []

  for (const relatedTable of relatedTablesForRecord) {
    database
      .prepare(/* sql */ `
        UPDATE ${relatedTable}
        SET
          recordDelete_username = ?,
          recordDelete_timeMillis = ?
        WHERE
          ${recordIdColumns.get(recordTable)} = ?
          AND recordDelete_timeMillis IS NULL
      `)
      .run(user.username, rightNowMillis, recordId)
  }

  if (isAuditLoggingEnabled && result.changes > 0) {
    if (configAuditInfo !== undefined) {
      createAuditLogEntries(
        {
          mainRecordId: recordId,
          mainRecordType: configAuditInfo.mainRecordType,
          updateTable: recordTable as ConfigRecordTable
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
    } else if (childAuditInfo !== undefined && recordBefore !== undefined) {
      const parentId = (recordBefore as Record<string, unknown>)[
        childAuditInfo.parentIdColumn
      ] as number | string

      createAuditLogEntries(
        {
          mainRecordId: parentId,
          mainRecordType: childAuditInfo.mainRecordType,
          recordIndex: recordId,
          updateTable: recordTable as ChildRecordTable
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
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  // Clear cache for tables that are cached
  if (cacheTableNames.includes(recordTable as CacheTableNames)) {
    clearCacheByTableName(recordTable as CacheTableNames)
  }

  if (portalTableNames.has(recordTable as RecordTable)) {
    startSyncDataToPortalTask()
  }

  return result.changes > 0
}
