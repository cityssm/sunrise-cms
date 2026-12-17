import { clearCacheByTableName } from '../helpers/cache.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import updateRecordOrderNumber from './updateRecordOrderNumber.js';
const recordIdColumns = new Map([
    ['BurialSiteStatuses', 'burialSiteStatusId'],
    ['BurialSiteTypes', 'burialSiteTypeId'],
    ['CommittalTypes', 'committalTypeId'],
    ['CommentTypes', 'commentTypeId'],
    ['ContractTypes', 'contractTypeId'],
    ['FeeCategories', 'feeCategoryId'],
    ['IntermentContainerTypes', 'intermentContainerTypeId'],
    ['IntermentDepths', 'intermentDepthId'],
    ['PaymentTypes', 'paymentTypeId'],
    ['ServiceTypes', 'serviceTypeId'],
    ['WorkOrderMilestoneTypes', 'workOrderMilestoneTypeId'],
    ['WorkOrderStatuses', 'workOrderStatusId'],
    ['WorkOrderTypes', 'workOrderTypeId']
]);
export function moveRecordDown(recordTable, recordId, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const currentOrderNumber = getCurrentOrderNumber(recordTable, recordId, database);
    database
        .prepare(`
      UPDATE ${recordTable}
      SET
        orderNumber = orderNumber - 1
      WHERE
        recordDelete_timeMillis IS NULL
        AND orderNumber = ? + 1
    `)
        .run(currentOrderNumber);
    const wasSuccessful = updateRecordOrderNumber(recordTable, recordId, currentOrderNumber + 1, database);
    if (connectedDatabase === undefined) {
        database.close();
    }
    clearCacheByTableName(recordTable);
    return wasSuccessful;
}
export function moveRecordDownToBottom(recordTable, recordId, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const currentOrderNumber = getCurrentOrderNumber(recordTable, recordId, database);
    const { maxOrderNumber } = database
        .prepare(`
      SELECT
        MAX(orderNumber) AS maxOrderNumber
      FROM
        ${recordTable}
      WHERE
        recordDelete_timeMillis IS NULL
    `)
        .get();
    if (currentOrderNumber !== maxOrderNumber) {
        updateRecordOrderNumber(recordTable, recordId, maxOrderNumber + 1, database);
        database
            .prepare(`
        UPDATE ${recordTable}
        SET
          orderNumber = orderNumber - 1
        WHERE
          recordDelete_timeMillis IS NULL
          AND orderNumber > ?
      `)
            .run(currentOrderNumber);
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    clearCacheByTableName(recordTable);
    return true;
}
export function moveRecordUp(recordTable, recordId, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const currentOrderNumber = getCurrentOrderNumber(recordTable, recordId, database);
    if (currentOrderNumber <= 0) {
        if (connectedDatabase === undefined) {
            database.close();
        }
        return true;
    }
    database
        .prepare(`
      UPDATE ${recordTable}
      SET
        orderNumber = orderNumber + 1
      WHERE
        recordDelete_timeMillis IS NULL
        AND orderNumber = ? - 1
    `)
        .run(currentOrderNumber);
    const wasSuccessful = updateRecordOrderNumber(recordTable, recordId, currentOrderNumber - 1, database);
    if (connectedDatabase === undefined) {
        database.close();
    }
    clearCacheByTableName(recordTable);
    return wasSuccessful;
}
export function moveRecordUpToTop(recordTable, recordId, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const currentOrderNumber = getCurrentOrderNumber(recordTable, recordId, database);
    if (currentOrderNumber > 0) {
        updateRecordOrderNumber(recordTable, recordId, -1, database);
        database
            .prepare(`
        UPDATE ${recordTable}
        SET
          orderNumber = orderNumber + 1
        WHERE
          recordDelete_timeMillis IS NULL
          AND orderNumber < ?
      `)
            .run(currentOrderNumber);
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    clearCacheByTableName(recordTable);
    return true;
}
function getCurrentOrderNumber(recordTable, recordId, database) {
    const currentOrderNumber = database
        .prepare(`
        SELECT
          orderNumber
        FROM
          ${recordTable}
        WHERE
          ${recordIdColumns.get(recordTable)} = ?
      `)
        .get(recordId).orderNumber;
    return currentOrderNumber;
}
