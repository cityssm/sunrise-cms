import { dateToInteger } from '@cityssm/utils-datetime';
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import { startMsGraphCalendarTask } from '../integrations/msGraphCalendar/taskStart.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
export default function deleteContract(contractId, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const currentDateInteger = dateToInteger(new Date());
    const activeWorkOrder = database
        .prepare(`
      SELECT
        workOrderId
      FROM
        WorkOrders
      WHERE
        recordDelete_timeMillis IS NULL
        AND workOrderId IN (
          SELECT
            workOrderId
          FROM
            WorkOrderContracts
          WHERE
            contractId = ?
            AND recordDelete_timeMillis IS NULL
        )
        AND (
          workOrderCloseDate IS NULL
          OR workOrderCloseDate >= ?
        )
    `)
        .get(contractId, currentDateInteger);
    if (activeWorkOrder !== undefined) {
        if (connectedDatabase === undefined) {
            database.close();
        }
        return false;
    }
    const recordBefore = isAuditLoggingEnabled
        ? database
            .prepare(`
          SELECT
            *
          FROM
            Contracts
          WHERE
            contractId = ?
            AND recordDelete_timeMillis IS NULL
        `)
            .get(contractId)
        : undefined;
    const rightNowMillis = Date.now();
    for (const tableName of ['Contracts', 'ContractFields', 'ContractComments']) {
        database
            .prepare(`
        UPDATE ${tableName}
        SET
          recordDelete_username = ?,
          recordDelete_timeMillis = ?
        WHERE
          contractId = ?
          AND recordDelete_timeMillis IS NULL
      `)
            .run(user.username, rightNowMillis, contractId);
    }
    if (isAuditLoggingEnabled) {
        createAuditLogEntries({
            mainRecordId: contractId,
            mainRecordType: 'contract',
            updateTable: 'Contracts'
        }, [
            {
                property: '*',
                type: 'deleted',
                from: recordBefore,
                to: undefined
            }
        ], user, database);
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    startMsGraphCalendarTask();
    return true;
}
