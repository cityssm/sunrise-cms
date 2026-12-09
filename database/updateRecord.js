import getObjectDifference from '@cityssm/object-difference';
import { clearCacheByTableName } from '../helpers/cache.helpers.js';
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
const recordNameIdColumns = new Map([
    ['BurialSiteStatuses', ['burialSiteStatus', 'burialSiteStatusId']],
    ['PaymentTypes', ['paymentType', 'paymentTypeId']],
    [
        'WorkOrderMilestoneTypes',
        ['workOrderMilestoneType', 'workOrderMilestoneTypeId']
    ],
    ['WorkOrderStatuses', ['workOrderStatus', 'workOrderStatusId']],
    ['WorkOrderTypes', ['workOrderType', 'workOrderTypeId']]
]);
const recordAuditInfo = new Map([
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
]);
function updateRecord(record, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const columnNames = recordNameIdColumns.get(record.recordTable);
    if (columnNames === undefined) {
        throw new Error(`Invalid record table: ${record.recordTable}`);
    }
    const auditInfo = recordAuditInfo.get(record.recordTable);
    const recordBefore = isAuditLoggingEnabled && auditInfo !== undefined
        ? database
            .prepare(`
            SELECT
              *
            FROM
              ${record.recordTable}
            WHERE
              ${auditInfo.recordIdColumn} = ?
              AND recordDelete_timeMillis IS NULL
          `)
            .get(record.recordId)
        : undefined;
    const result = database
        .prepare(`
      UPDATE ${record.recordTable}
      SET
        ${columnNames[0]} = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND ${columnNames[1]} = ?
    `)
        .run(record.recordName, user.username, Date.now(), record.recordId);
    if (isAuditLoggingEnabled && auditInfo !== undefined && result.changes > 0) {
        const recordAfter = database
            .prepare(`
        SELECT
          *
        FROM
          ${record.recordTable}
        WHERE
          ${auditInfo.recordIdColumn} = ?
      `)
            .get(record.recordId);
        const differences = getObjectDifference(recordBefore, recordAfter);
        if (differences.length > 0) {
            createAuditLogEntries({
                mainRecordId: record.recordId,
                mainRecordType: auditInfo.mainRecordType,
                updateTable: record.recordTable
            }, differences, user, database);
        }
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    clearCacheByTableName(record.recordTable);
    return result.changes > 0;
}
export function updateBurialSiteStatus(burialSiteStatusId, burialSiteStatus, user, connectedDatabase) {
    return updateRecord({
        recordId: burialSiteStatusId,
        recordName: burialSiteStatus,
        recordTable: 'BurialSiteStatuses'
    }, user, connectedDatabase);
}
export function updateWorkOrderMilestoneType(workOrderMilestoneTypeId, workOrderMilestoneType, user, connectedDatabase) {
    return updateRecord({
        recordId: workOrderMilestoneTypeId,
        recordName: workOrderMilestoneType,
        recordTable: 'WorkOrderMilestoneTypes'
    }, user, connectedDatabase);
}
export function updatePaymentType(paymentTypeId, paymentType, user, connectedDatabase) {
    return updateRecord({
        recordId: paymentTypeId,
        recordName: paymentType,
        recordTable: 'PaymentTypes'
    }, user, connectedDatabase);
}
export function updateWorkOrderStatus(workOrderStatusId, workOrderStatus, workOrderStatusIconClass, workOrderStatusColor, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const recordBefore = isAuditLoggingEnabled
        ? database
            .prepare(`
          SELECT
            *
          FROM
            WorkOrderStatuses
          WHERE
            workOrderStatusId = ?
            AND recordDelete_timeMillis IS NULL
        `)
            .get(workOrderStatusId)
        : undefined;
    const result = database
        .prepare(`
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
        .run(workOrderStatus, workOrderStatusIconClass, workOrderStatusColor, user.username, Date.now(), workOrderStatusId);
    if (isAuditLoggingEnabled && result.changes > 0) {
        const recordAfter = database
            .prepare(`
        SELECT
          *
        FROM
          WorkOrderStatuses
        WHERE
          workOrderStatusId = ?
      `)
            .get(workOrderStatusId);
        const differences = getObjectDifference(recordBefore, recordAfter);
        if (differences.length > 0) {
            createAuditLogEntries({
                mainRecordId: workOrderStatusId,
                mainRecordType: 'workOrderStatus',
                updateTable: 'WorkOrderStatuses'
            }, differences, user, database);
        }
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    clearCacheByTableName('WorkOrderStatuses');
    return result.changes > 0;
}
export function updateWorkOrderType(workOrderTypeId, workOrderType, user, connectedDatabase) {
    return updateRecord({
        recordId: workOrderTypeId,
        recordName: workOrderType,
        recordTable: 'WorkOrderTypes'
    }, user, connectedDatabase);
}
