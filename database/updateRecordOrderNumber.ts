import type { DatabaseSync } from 'node:sqlite'

type RecordTable =
  | 'BurialSiteStatuses'
  | 'BurialSiteTypeFields'
  | 'BurialSiteTypes'
  | 'CommentTypes'
  | 'CommittalTypes'
  | 'ContractTypeFields'
  | 'ContractTypes'
  | 'FeeCategories'
  | 'Fees'
  | 'IntermentContainerTypes'
  | 'IntermentDepths'
  | 'PaymentTypes'
  | 'ServiceTypes'
  | 'WorkOrderMilestoneTypes'
  | 'WorkOrderStatuses'
  | 'WorkOrderTypes'

const recordIdColumns = new Map<RecordTable, string>([
  ['BurialSiteStatuses', 'burialSiteStatusId'],
  ['BurialSiteTypeFields', 'burialSiteTypeFieldId'],
  ['BurialSiteTypes', 'burialSiteTypeId'],
  ['CommentTypes', 'commentTypeId'],
  ['CommittalTypes', 'committalTypeId'],
  ['ContractTypeFields', 'contractTypeFieldId'],
  ['ContractTypes', 'contractTypeId'],
  ['FeeCategories', 'feeCategoryId'],
  ['Fees', 'feeId'],
  ['IntermentContainerTypes', 'intermentContainerTypeId'],
  ['IntermentDepths', 'intermentDepthId'],
  ['PaymentTypes', 'paymentTypeId'],
  ['ServiceTypes', 'serviceTypeId'],
  ['WorkOrderMilestoneTypes', 'workOrderMilestoneTypeId'],
  ['WorkOrderStatuses', 'workOrderStatusId'],
  ['WorkOrderTypes', 'workOrderTypeId']
])

export default function updateRecordOrderNumber(
  recordTable: RecordTable,
  recordId: number | string,
  orderNumber: number | string,
  connectedDatabase: DatabaseSync
): boolean {
  const result = connectedDatabase
    .prepare(/* sql */ `
      UPDATE ${recordTable}
      SET
        orderNumber = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND ${recordIdColumns.get(recordTable)} = ?
    `)
    .run(orderNumber, recordId)

  return result.changes > 0
}
