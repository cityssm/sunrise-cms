import getObjectDifference from '@cityssm/object-difference';
import { dateStringToInteger, timeStringToInteger } from '@cityssm/utils-datetime';
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
import { getValidCommentTypeId } from './commentTypes.helpers.js';
export default function updateWorkOrderComment(commentForm, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const commentTypeId = getValidCommentTypeId(commentForm.commentTypeId, 'canCommentOnWorkOrders', database);
    const recordBefore = isAuditLoggingEnabled
        ? database
            .prepare(`
          SELECT
            *
          FROM
            WorkOrderComments
          WHERE
            workOrderCommentId = ?
            AND recordDelete_timeMillis IS NULL
        `)
            .get(commentForm.workOrderCommentId)
        : undefined;
    const result = database
        .prepare(`
      UPDATE WorkOrderComments
      SET
        commentDate = ?,
        commentTime = ?,
        commentTypeId = ?,
        comment = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND workOrderCommentId = ?
    `)
        .run(dateStringToInteger(commentForm.commentDateString), timeStringToInteger(commentForm.commentTimeString), commentTypeId, commentForm.comment, user.username, Date.now(), commentForm.workOrderCommentId);
    if (isAuditLoggingEnabled &&
        recordBefore !== undefined &&
        result.changes > 0) {
        const parentId = recordBefore
            .workOrderId;
        const recordAfter = database
            .prepare(`
        SELECT
          *
        FROM
          WorkOrderComments
        WHERE
          workOrderCommentId = ?
      `)
            .get(commentForm.workOrderCommentId);
        const differences = getObjectDifference(recordBefore, recordAfter);
        if (differences.length > 0) {
            createAuditLogEntries({
                mainRecordId: parentId,
                mainRecordType: 'workOrder',
                recordIndex: commentForm.workOrderCommentId,
                updateTable: 'WorkOrderComments'
            }, differences, user, database);
        }
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    return result.changes > 0;
}
