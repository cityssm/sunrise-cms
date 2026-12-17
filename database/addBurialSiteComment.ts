import type { DatabaseSync } from 'node:sqlite'

import { dateToInteger, dateToTimeInteger } from '@cityssm/utils-datetime'

import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'
import { getValidCommentTypeId } from './commentTypes.helpers.js'

export type AddBurialSiteCommentForm = {
  burialSiteId: string
  comment: string
  commentTypeId?: number | string
}

export default function addBurialSiteComment(
  commentForm: AddBurialSiteCommentForm,
  user: User,
  connectedDatabase?: DatabaseSync
): number {
  const database = connectedDatabase ?? getDatabaseConnection()

  const rightNow = new Date()
  const commentTypeId = getValidCommentTypeId(
    commentForm.commentTypeId,
    'canCommentOnBurialSites',
    database
  )

  const result = database
    .prepare(/* sql */ `
      INSERT INTO
        BurialSiteComments (
          burialSiteId,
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
      commentForm.burialSiteId,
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
          BurialSiteComments
        WHERE
          burialSiteCommentId = ?
      `)
      .get(result.lastInsertRowid)

    createAuditLogEntries(
      {
        mainRecordId: commentForm.burialSiteId,
        mainRecordType: 'burialSite',
        recordIndex: String(result.lastInsertRowid),
        updateTable: 'BurialSiteComments'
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
