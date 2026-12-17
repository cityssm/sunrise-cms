import type { DatabaseSync, SQLOutputValue } from 'node:sqlite'

import {
  dateIntegerToString,
  timeIntegerToPeriodString,
  timeIntegerToString
} from '@cityssm/utils-datetime'

import { getDatabaseConnection } from '../helpers/database.helpers.js'
import type { WorkOrderComment } from '../types/record.types.js'

export default function getWorkOrderComments(
  workOrderId: number | string,
  connectedDatabase?: DatabaseSync
): WorkOrderComment[] {
  const database = connectedDatabase ?? getDatabaseConnection(true)

  database.function(
    'userFn_dateIntegerToString',
    {
      deterministic: true
    },
    (dateInteger: SQLOutputValue) => dateIntegerToString(dateInteger as number)
  )

  database.function(
    'userFn_timeIntegerToString',
    {
      deterministic: true
    },
    (timeInteger: SQLOutputValue) => timeIntegerToString(timeInteger as number)
  )

  database.function(
    'userFn_timeIntegerToPeriodString',
    {
      deterministic: true
    },
    (timeInteger: SQLOutputValue) =>
      timeIntegerToPeriodString(timeInteger as number)
  )

  const workOrderComments = database
    .prepare(/* sql */ `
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
    .all(workOrderId) as WorkOrderComment[]

  if (connectedDatabase === undefined) {
    database.close()
  }

  return workOrderComments
}
