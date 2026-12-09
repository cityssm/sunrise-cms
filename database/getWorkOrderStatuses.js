import { getDatabaseConnection } from '../helpers/database.helpers.js';
import updateRecordOrderNumber from './updateRecordOrderNumber.js';
export default function getWorkOrderStatuses(connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const workOrderStatuses = database
        .prepare(`
      SELECT
        workOrderStatusId,
        workOrderStatus,
        workOrderStatusIconClass,
        workOrderStatusColor,
        orderNumber
      FROM
        WorkOrderStatuses
      WHERE
        recordDelete_timeMillis IS NULL
      ORDER BY
        orderNumber,
        workOrderStatus
    `)
        .all();
    let expectedOrderNumber = 0;
    for (const workOrderStatus of workOrderStatuses) {
        if (workOrderStatus.orderNumber !== expectedOrderNumber) {
            updateRecordOrderNumber('WorkOrderStatuses', workOrderStatus.workOrderStatusId, expectedOrderNumber, database);
            workOrderStatus.orderNumber = expectedOrderNumber;
        }
        expectedOrderNumber += 1;
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    return workOrderStatuses;
}
