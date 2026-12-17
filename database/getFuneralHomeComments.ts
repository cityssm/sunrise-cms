import type { DatabaseSync, SQLOutputValue } from 'node:sqlite'

import {
  dateIntegerToString,
  timeIntegerToPeriodString,
  timeIntegerToString
} from '@cityssm/utils-datetime'

import { getDatabaseConnection } from '../helpers/database.helpers.js'
import type { FuneralHomeComment } from '../types/record.types.js'

export default function getFuneralHomeComments(
  funeralHomeId: number | string,
  connectedDatabase?: DatabaseSync
): FuneralHomeComment[] {
  const database = connectedDatabase ?? getDatabaseConnection(true)

  database.function(
    'userFn_dateIntegerToString',
    { deterministic: true },
    (dateInteger: SQLOutputValue) =>
      dateIntegerToString(dateInteger as number)
  )
  database.function(
    'userFn_timeIntegerToString',
    { deterministic: true },
    (timeInteger: SQLOutputValue) =>
      timeIntegerToString(timeInteger as number)
  )
  database.function(
    'userFn_timeIntegerToPeriodString',
    { deterministic: true },
    (timeInteger: SQLOutputValue) =>
      timeIntegerToPeriodString(timeInteger as number)
  )

  const comments = database
    .prepare(/* sql */ `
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
    .all(funeralHomeId) as FuneralHomeComment[]

  if (connectedDatabase === undefined) {
    database.close()
  }

  return comments
}
