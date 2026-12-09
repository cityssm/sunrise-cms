import { clearCacheByTableName } from '../helpers/cache.helpers.js';
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
import { getAuditableRecords } from './getAuditableRecords.js';
export default function addWorkOrderStatus(workOrderStatus, orderNumber, workOrderStatusIconClass, workOrderStatusColor, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const rightNowMillis = Date.now();
    const result = database
        .prepare(`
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
        .run(workOrderStatus, workOrderStatusIconClass, workOrderStatusColor, orderNumber === '' ? -1 : orderNumber, user.username, rightNowMillis, user.username, rightNowMillis);
    const recordId = result.lastInsertRowid;
    if (isAuditLoggingEnabled) {
        const recordAfter = getAuditableRecords('WorkOrderStatuses', recordId, database);
        createAuditLogEntries({
            mainRecordId: recordId,
            mainRecordType: 'workOrderStatus',
            updateTable: 'WorkOrderStatuses'
        }, [
            {
                property: '*',
                type: 'created',
                from: undefined,
                to: recordAfter
            }
        ], user, database);
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    clearCacheByTableName('WorkOrderStatuses');
    return recordId;
}
