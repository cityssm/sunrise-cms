import { dateIntegerToString, timeIntegerToPeriodString, timeIntegerToString } from '@cityssm/utils-datetime';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
export default function getWorkOrderComments(workOrderId, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection(true);
    database.function('userFn_dateIntegerToString', {
        deterministic: true
    }, (dateInteger) => dateIntegerToString(dateInteger));
    database.function('userFn_timeIntegerToString', {
        deterministic: true
    }, (timeInteger) => timeIntegerToString(timeInteger));
    database.function('userFn_timeIntegerToPeriodString', {
        deterministic: true
    }, (timeInteger) => timeIntegerToPeriodString(timeInteger));
    const workOrderComments = database
        .prepare(`
      SELECT
        workOrderCommentId,
        woc.commentTypeId,
        ct.commentType,
        commentDate,
        userFn_dateIntegerToString (commentDate) AS commentDateString,
        commentTime,
        userFn_timeIntegerToString (commentTime) AS commentTimeString,
        userFn_timeIntegerToPeriodString (commentTime) AS commentTimePeriodString,
        woc.comment,
        woc.recordCreate_username,
        woc.recordUpdate_username
      FROM
        WorkOrderComments woc
        LEFT JOIN CommentTypes ct ON woc.commentTypeId = ct.commentTypeId
      WHERE
        woc.recordDelete_timeMillis IS NULL
        AND woc.workOrderId = ?
      ORDER BY
        woc.commentDate DESC,
        woc.commentTime DESC,
        woc.workOrderCommentId DESC
    `)
        .all(workOrderId);
    if (connectedDatabase === undefined) {
        database.close();
    }
    return workOrderComments;
}
