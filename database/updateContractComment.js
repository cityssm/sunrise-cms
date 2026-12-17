import getObjectDifference from '@cityssm/object-difference';
import { dateStringToInteger, timeStringToInteger } from '@cityssm/utils-datetime';
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
import { getValidCommentTypeId } from './commentTypes.helpers.js';
export default function updateContractComment(commentForm, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const commentTypeId = getValidCommentTypeId(commentForm.commentTypeId, 'canCommentOnContracts', database);
    const recordBefore = isAuditLoggingEnabled
        ? database
            .prepare(`
          SELECT
            *
          FROM
            ContractComments
          WHERE
            contractCommentId = ?
            AND recordDelete_timeMillis IS NULL
        `)
            .get(commentForm.contractCommentId)
        : undefined;
    const result = database
        .prepare(`
      UPDATE ContractComments
      SET
        commentDate = ?,
        commentTime = ?,
        commentTypeId = ?,
        comment = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND contractCommentId = ?
    `)
        .run(dateStringToInteger(commentForm.commentDateString), timeStringToInteger(commentForm.commentTimeString), commentTypeId, commentForm.comment, user.username, Date.now(), commentForm.contractCommentId);
    if (isAuditLoggingEnabled &&
        recordBefore !== undefined &&
        result.changes > 0) {
        const parentId = recordBefore
            .contractId;
        const recordAfter = database
            .prepare(`
        SELECT
          *
        FROM
          ContractComments
        WHERE
          contractCommentId = ?
      `)
            .get(commentForm.contractCommentId);
        const differences = getObjectDifference(recordBefore, recordAfter);
        if (differences.length > 0) {
            createAuditLogEntries({
                mainRecordId: parentId,
                mainRecordType: 'contract',
                recordIndex: commentForm.contractCommentId,
                updateTable: 'ContractComments'
            }, differences, user, database);
        }
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    return result.changes > 0;
}
