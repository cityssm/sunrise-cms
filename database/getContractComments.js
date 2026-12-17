import { dateIntegerToString, timeIntegerToPeriodString, timeIntegerToString } from '@cityssm/utils-datetime';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
export default function getContractComments(contractId, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    database.function('userFn_dateIntegerToString', {
        deterministic: true
    }, (dateInteger) => dateIntegerToString(dateInteger));
    database.function('userFn_timeIntegerToString', {
        deterministic: true
    }, (timeInteger) => timeIntegerToString(timeInteger));
    database.function('userFn_timeIntegerToPeriodString', {
        deterministic: true
    }, (timeInteger) => timeIntegerToPeriodString(timeInteger));
    const comments = database
        .prepare(`
      SELECT
        contractCommentId,
        cc.commentTypeId,
        ct.commentType,
        commentDate,
        userFn_dateIntegerToString (commentDate) AS commentDateString,
        commentTime,
        userFn_timeIntegerToString (commentTime) AS commentTimeString,
        userFn_timeIntegerToPeriodString (commentTime) AS commentTimePeriodString,
        cc.comment,
        cc.recordCreate_username,
        cc.recordUpdate_username
      FROM
        ContractComments cc
        LEFT JOIN CommentTypes ct ON cc.commentTypeId = ct.commentTypeId
      WHERE
        cc.recordDelete_timeMillis IS NULL
        AND cc.contractId = ?
      ORDER BY
        cc.commentDate DESC,
        cc.commentTime DESC,
        cc.contractCommentId DESC
    `)
        .all(contractId);
    if (connectedDatabase === undefined) {
        database.close();
    }
    return comments;
}
