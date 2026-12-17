import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
import getUser from './getUser.js';
function insertNewUser(options, user, database) {
    const rightNowMillis = Date.now();
    const result = database
        .prepare(`
      INSERT INTO
        Users (
          username,
          isActive,
          canUpdateCemeteries,
          canUpdateContracts,
          canUpdateTransactions,
          canUpdateWorkOrders,
          isAdmin,
          recordCreate_username,
          recordCreate_timeMillis,
          recordUpdate_username,
          recordUpdate_timeMillis
        )
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
        .run(options.username, 1, options.canUpdateCemeteries ? 1 : 0, options.canUpdateContracts ? 1 : 0, options.canUpdateTransactions ? 1 : 0, options.canUpdateWorkOrders ? 1 : 0, options.isAdmin ? 1 : 0, user.username, rightNowMillis, user.username, rightNowMillis);
    return result.changes > 0;
}
function restoreDeletedUser(options, user, database) {
    const rightNowMillis = Date.now();
    const result = database
        .prepare(`
      UPDATE Users
      SET
        isActive = ?,
        canUpdateCemeteries = ?,
        canUpdateContracts = ?,
        canUpdateTransactions = ?,
        canUpdateWorkOrders = ?,
        isAdmin = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?,
        recordDelete_username = NULL,
        recordDelete_timeMillis = NULL
      WHERE
        username = ?
    `)
        .run(1, options.canUpdateCemeteries ? 1 : 0, options.canUpdateContracts ? 1 : 0, options.canUpdateTransactions ? 1 : 0, options.canUpdateWorkOrders ? 1 : 0, options.isAdmin ? 1 : 0, user.username, rightNowMillis, options.username);
    return result.changes > 0;
}
export default function addUser(options, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const recordDeleteTimeMillisResult = database
        .prepare(`
      SELECT
        recordDelete_timeMillis
      FROM
        Users
      WHERE
        username = ?
    `)
        .get(options.username);
    let success = false;
    if (recordDeleteTimeMillisResult === undefined) {
        success = insertNewUser(options, user, database);
    }
    else if (recordDeleteTimeMillisResult.recordDelete_timeMillis !== null) {
        success = restoreDeletedUser(options, user, database);
    }
    if (success && isAuditLoggingEnabled) {
        const recordAfter = getUser(options.username, database);
        createAuditLogEntries({
            mainRecordId: options.username,
            mainRecordType: 'user',
            updateTable: 'Users'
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
    return success;
}
