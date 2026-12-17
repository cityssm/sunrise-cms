import type { DatabaseSync, SQLOutputValue } from 'node:sqlite'

import {
  dateIntegerToString,
  timeIntegerToPeriodString,
  timeIntegerToString
} from '@cityssm/utils-datetime'

import { getDatabaseConnection } from '../helpers/database.helpers.js'
import type { BurialSiteComment } from '../types/record.types.js'

export default function getBurialSiteComments(
  burialSiteId: number | string,
  connectedDatabase?: DatabaseSync
): BurialSiteComment[] {
  const database = connectedDatabase ?? getDatabaseConnection(true)

  database.function(
    'userFn_dateIntegerToString',
    {
      deterministic: true
    },
    (dateInteger: SQLOutputValue): string =>
      dateIntegerToString(dateInteger as number)
  )

  database.function(
    'userFn_timeIntegerToString',
    {
      deterministic: true
    },
    (timeInteger: SQLOutputValue): string =>
      timeIntegerToString(timeInteger as number)
  )

  database.function(
    'userFn_timeIntegerToPeriodString',
    {
      deterministic: true
    },
    (timeInteger: SQLOutputValue): string =>
      timeIntegerToPeriodString(timeInteger as number)
  )

  const comments = database
    .prepare(/* sql */ `
      SELECT
        burialSiteCommentId,
        bsc.commentTypeId,
        ct.commentType,
        commentDate,
        userFn_dateIntegerToString (commentDate) AS commentDateString,
        commentTime,
        userFn_timeIntegerToString (commentTime) AS commentTimeString,
        userFn_timeIntegerToPeriodString (commentTime) AS commentTimePeriodString,
        bsc.comment,
        bsc.recordCreate_username,
        bsc.recordUpdate_username
      FROM
        BurialSiteComments bsc
        LEFT JOIN CommentTypes ct ON bsc.commentTypeId = ct.commentTypeId
      WHERE
        bsc.recordDelete_timeMillis IS NULL
        AND bsc.burialSiteId = ?
      ORDER BY
        bsc.commentDate DESC,
        bsc.commentTime DESC,
        bsc.burialSiteCommentId DESC
    `)
    .all(burialSiteId) as BurialSiteComment[]

  if (connectedDatabase === undefined) {
    database.close()
  }

  return comments
}
