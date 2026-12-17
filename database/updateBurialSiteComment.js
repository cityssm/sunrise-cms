import getObjectDifference from '@cityssm/object-difference';
import { dateStringToInteger, timeStringToInteger } from '@cityssm/utils-datetime';
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
import { getValidCommentTypeId } from './commentTypes.helpers.js';
export default function updateBurialSiteComment(commentForm, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const commentTypeId = getValidCommentTypeId(commentForm.commentTypeId, 'canCommentOnBurialSites', database);
    const recordBefore = isAuditLoggingEnabled
        ? database
            .prepare(`
          SELECT
            *
          FROM
            BurialSiteComments
          WHERE
            burialSiteCommentId = ?
            AND recordDelete_timeMillis IS NULL
        `)
            .get(commentForm.burialSiteCommentId)
        : undefined;
    const result = database
        .prepare(`
      UPDATE BurialSiteComments
      SET
        commentDate = ?,
        commentTime = ?,
        commentTypeId = ?,
        comment = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND burialSiteCommentId = ?
    `)
        .run(dateStringToInteger(commentForm.commentDateString), timeStringToInteger(commentForm.commentTimeString), commentTypeId, commentForm.comment, user.username, Date.now(), commentForm.burialSiteCommentId);
    if (isAuditLoggingEnabled &&
        recordBefore !== undefined &&
        result.changes > 0) {
        const parentId = recordBefore
            .burialSiteId;
        const recordAfter = database
            .prepare(`
        SELECT
          *
        FROM
          BurialSiteComments
        WHERE
          burialSiteCommentId = ?
      `)
            .get(commentForm.burialSiteCommentId);
        const differences = getObjectDifference(recordBefore, recordAfter);
        if (differences.length > 0) {
            createAuditLogEntries({
                mainRecordId: parentId,
                mainRecordType: 'burialSite',
                recordIndex: commentForm.burialSiteCommentId,
                updateTable: 'BurialSiteComments'
            }, differences, user, database);
        }
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    return result.changes > 0;
}
