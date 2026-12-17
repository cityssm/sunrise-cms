import { dateToInteger, dateToTimeInteger } from '@cityssm/utils-datetime';
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
import { getValidCommentTypeId } from './commentTypes.helpers.js';
export default function addWorkOrderComment(workOrderCommentForm, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const rightNow = new Date();
    const commentTypeId = getValidCommentTypeId(workOrderCommentForm.commentTypeId, 'canCommentOnWorkOrders', database);
    const result = database
        .prepare(`
      INSERT INTO
        WorkOrderComments (
          workOrderId,
          commentTypeId,
          commentDate,
          commentTime,
          comment,
          recordCreate_username,
          recordCreate_timeMillis,
          recordUpdate_username,
          recordUpdate_timeMillis
        )
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
        .run(workOrderCommentForm.workOrderId, commentTypeId, dateToInteger(rightNow), dateToTimeInteger(rightNow) ?? 0, workOrderCommentForm.comment, user.username, rightNow.getTime(), user.username, rightNow.getTime());
    if (isAuditLoggingEnabled) {
        const recordAfter = database
            .prepare(`
        SELECT
          *
        FROM
          WorkOrderComments
        WHERE
          workOrderCommentId = ?
      `)
            .get(result.lastInsertRowid);
        createAuditLogEntries({
            mainRecordId: workOrderCommentForm.workOrderId,
            mainRecordType: 'workOrder',
            recordIndex: String(result.lastInsertRowid),
            updateTable: 'WorkOrderComments'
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
    return result.lastInsertRowid;
}
