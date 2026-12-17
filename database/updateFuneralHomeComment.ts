import type { DatabaseSync } from 'node:sqlite'

import getObjectDifference from '@cityssm/object-difference'
import {
  type DateString,
  type TimeString,
  dateStringToInteger,
  timeStringToInteger
} from '@cityssm/utils-datetime'

import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'
import { getValidCommentTypeId } from './commentTypes.helpers.js'

export type UpdateFuneralHomeCommentForm = {
  funeralHomeCommentId: number | string
  comment: string
  commentTypeId?: number | string
  commentDateString: DateString
  commentTimeString: TimeString
}

export default function updateFuneralHomeComment(
  commentForm: UpdateFuneralHomeCommentForm,
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  const database = connectedDatabase ?? getDatabaseConnection()
  const commentTypeId = getValidCommentTypeId(
    commentForm.commentTypeId,
    'canCommentOnFuneralHomes',
    database
  )

  const recordBefore = isAuditLoggingEnabled
    ? database
        .prepare(/* sql */ `
          SELECT
            *
          FROM
            FuneralHomeComments
          WHERE
            funeralHomeCommentId = ?
            AND recordDelete_timeMillis IS NULL
        `)
        .get(commentForm.funeralHomeCommentId)
    : undefined

  const result = database
    .prepare(/* sql */ `
      UPDATE FuneralHomeComments
      SET
        commentDate = ?,
        commentTime = ?,
        commentTypeId = ?,
        comment = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND funeralHomeCommentId = ?
    `)
    .run(
      dateStringToInteger(commentForm.commentDateString),
      timeStringToInteger(commentForm.commentTimeString),
      commentTypeId,
      commentForm.comment,
      user.username,
      Date.now(),
      commentForm.funeralHomeCommentId
    )

  if (
    isAuditLoggingEnabled &&
    recordBefore !== undefined &&
    result.changes > 0
  ) {
    const parentId = (recordBefore as Record<string, unknown>)
      .funeralHomeId as number

    const recordAfter = database
      .prepare(/* sql */ `
        SELECT
          *
        FROM
          FuneralHomeComments
        WHERE
          funeralHomeCommentId = ?
      `)
      .get(commentForm.funeralHomeCommentId)

    const differences = getObjectDifference(recordBefore, recordAfter)

    if (differences.length > 0) {
      createAuditLogEntries(
        {
          mainRecordId: parentId,
          mainRecordType: 'funeralHome',
          recordIndex: commentForm.funeralHomeCommentId,
          updateTable: 'FuneralHomeComments'
        },
        differences,
        user,
        database
      )
    }
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  return result.changes > 0
}
