import type { DatabaseSync } from 'node:sqlite'

import { dateToInteger, dateToTimeInteger } from '@cityssm/utils-datetime'

import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'
import { getValidCommentTypeId } from './commentTypes.helpers.js'

export type AddFuneralHomeCommentForm = {
  funeralHomeId: number | string
  comment: string
  commentTypeId?: number | string
}

export default function addFuneralHomeComment(
  commentForm: AddFuneralHomeCommentForm,
  user: User,
  connectedDatabase?: DatabaseSync
): number {
  const database = connectedDatabase ?? getDatabaseConnection()
  const rightNow = new Date()
  const commentTypeId = getValidCommentTypeId(
    commentForm.commentTypeId,
    'canCommentOnFuneralHomes',
    database
  )

  const result = database
    .prepare(/* sql */ `
      INSERT INTO
        FuneralHomeComments (
          funeralHomeId,
          commentTypeId,
          commentDate,
          commentTime,
          comment,
          recordCreate_username,
          recordCreate_timeMillis,
          recordUpdate_username,
          recordUpdate_timeMillis
        )
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      commentForm.funeralHomeId,
      commentTypeId,
      dateToInteger(rightNow),
      dateToTimeInteger(rightNow) ?? 0,
      commentForm.comment,
      user.username,
      rightNow.getTime(),
      user.username,
      rightNow.getTime()
    )

  if (isAuditLoggingEnabled) {
    const recordAfter = database
      .prepare(/* sql */ `
        SELECT
          *
        FROM
          FuneralHomeComments
        WHERE
          funeralHomeCommentId = ?
      `)
      .get(result.lastInsertRowid)

    createAuditLogEntries(
      {
        mainRecordId: commentForm.funeralHomeId,
        mainRecordType: 'funeralHome',
        recordIndex: String(result.lastInsertRowid),
        updateTable: 'FuneralHomeComments'
      },
      [
        {
          property: '*',
          type: 'created',
          from: undefined,
          to: recordAfter
        }
      ],
      user,
      database
    )
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  return result.lastInsertRowid as number
}
