import { cacheTableNames, clearCacheByTableName } from '../helpers/cache.helpers.js';
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import { startSyncDataToPortalTask } from '../integrations/portal/taskStart.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
const recordIdColumns = new Map([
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
]);
const relatedTables = new Map([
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
]);
const configTableAuditInfo = new Map([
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
]);
const childTableAuditInfo = new Map([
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
]);
const portalTableNames = new Set([
    'BurialSiteTypes',
    'CommittalTypes',
    'ContractTypes',
    'IntermentContainerTypes',
    'IntermentDepths'
]);
export function deleteRecord(recordTable, recordId, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const rightNowMillis = Date.now();
    const configAuditInfo = configTableAuditInfo.get(recordTable);
    const childAuditInfo = childTableAuditInfo.get(recordTable);
    const recordBefore = isAuditLoggingEnabled &&
        (configAuditInfo !== undefined || childAuditInfo !== undefined)
        ? database
            .prepare(`
            SELECT
              *
            FROM
              ${recordTable}
            WHERE
              ${recordIdColumns.get(recordTable)} = ?
              AND recordDelete_timeMillis IS NULL
          `)
            .get(recordId)
        : undefined;
    const result = database
        .prepare(`
      UPDATE ${recordTable}
      SET
        recordDelete_username = ?,
        recordDelete_timeMillis = ?
      WHERE
        ${recordIdColumns.get(recordTable)} = ?
        AND recordDelete_timeMillis IS NULL
    `)
        .run(user.username, rightNowMillis, recordId);
    const relatedTablesForRecord = relatedTables.get(recordTable) ?? [];
    for (const relatedTable of relatedTablesForRecord) {
        database
            .prepare(`
        UPDATE ${relatedTable}
        SET
          recordDelete_username = ?,
          recordDelete_timeMillis = ?
        WHERE
          ${recordIdColumns.get(recordTable)} = ?
          AND recordDelete_timeMillis IS NULL
      `)
            .run(user.username, rightNowMillis, recordId);
    }
    if (isAuditLoggingEnabled && result.changes > 0) {
        if (configAuditInfo !== undefined) {
            createAuditLogEntries({
                mainRecordId: recordId,
                mainRecordType: configAuditInfo.mainRecordType,
                updateTable: recordTable
            }, [
                {
                    property: '*',
                    type: 'deleted',
                    from: recordBefore,
                    to: undefined
                }
            ], user, database);
        }
        else if (childAuditInfo !== undefined && recordBefore !== undefined) {
            const parentId = recordBefore[childAuditInfo.parentIdColumn];
            createAuditLogEntries({
                mainRecordId: parentId,
                mainRecordType: childAuditInfo.mainRecordType,
                recordIndex: recordId,
                updateTable: recordTable
            }, [
                {
                    property: '*',
                    type: 'deleted',
                    from: recordBefore,
                    to: undefined
                }
            ], user, database);
        }
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    if (cacheTableNames.includes(recordTable)) {
        clearCacheByTableName(recordTable);
    }
    if (portalTableNames.has(recordTable)) {
        startSyncDataToPortalTask();
    }
    return result.changes > 0;
}
