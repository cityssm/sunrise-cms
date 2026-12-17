import { dateIntegerToString, timeIntegerToPeriodString, timeIntegerToString } from '@cityssm/utils-datetime';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
export default function getFuneralHomeComments(funeralHomeId, connectedDatabase) {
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
    const comments = database
        .prepare(`
      SELECT
        fhc.funeralHomeCommentId,
        fhc.commentTypeId,
        ct.commentType,
        fhc.commentDate,
        userFn_dateIntegerToString (fhc.commentDate) AS commentDateString,
        fhc.commentTime,
        userFn_timeIntegerToString (fhc.commentTime) AS commentTimeString,
        userFn_timeIntegerToPeriodString (fhc.commentTime) AS commentTimePeriodString,
        fhc.comment,
        fhc.recordCreate_username,
        fhc.recordUpdate_username
      FROM
        FuneralHomeComments fhc
        LEFT JOIN CommentTypes ct ON fhc.commentTypeId = ct.commentTypeId
      WHERE
        fhc.recordDelete_timeMillis IS NULL
        AND fhc.funeralHomeId = ?
      ORDER BY
        fhc.commentDate DESC,
        fhc.commentTime DESC,
        fhc.funeralHomeCommentId DESC
    `)
        .all(funeralHomeId);
    if (connectedDatabase === undefined) {
        database.close();
    }
    return comments;
}
