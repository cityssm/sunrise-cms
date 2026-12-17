import { clearCacheByTableName } from '../helpers/cache.helpers.js';
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
export default function addCommentType(commentType, canComment, orderNumber, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const rightNowMillis = Date.now();
    const result = database
        .prepare(`
      INSERT INTO
        CommentTypes (
          commentType,
          canCommentOnBurialSites,
          canCommentOnFuneralHomes,
          canCommentOnContracts,
          canCommentOnWorkOrders,
          orderNumber,
          recordCreate_username,
          recordCreate_timeMillis,
          recordUpdate_username,
          recordUpdate_timeMillis
        )
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
        .run(commentType, canComment.canCommentOnBurialSites ? 1 : 0, canComment.canCommentOnFuneralHomes ? 1 : 0, canComment.canCommentOnContracts ? 1 : 0, canComment.canCommentOnWorkOrders ? 1 : 0, orderNumber === '' ? -1 : orderNumber, user.username, rightNowMillis, user.username, rightNowMillis);
    const commentTypeId = result.lastInsertRowid;
    if (isAuditLoggingEnabled) {
        const recordAfter = database
            .prepare(`
        SELECT
          *
        FROM
          CommentTypes
        WHERE
          commentTypeId = ?
      `)
            .get(commentTypeId);
        createAuditLogEntries({
            mainRecordId: commentTypeId,
            mainRecordType: 'commentType',
            updateTable: 'CommentTypes'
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
    clearCacheByTableName('CommentTypes');
    return commentTypeId;
}
