import type { DatabaseSync } from 'node:sqlite'

import {
  type DateString,
  type TimeString,
  dateStringToInteger,
  dateToInteger,
  dateToTimeInteger,
  timeStringToInteger
} from '@cityssm/utils-datetime'

import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'
import { getValidCommentTypeId } from './commentTypes.helpers.js'

export type AddContractCommentForm = {
  contractId: number | string

  comment: string
  commentTypeId?: number | string
  commentDateString?: DateString
  commentTimeString?: TimeString
}

export default function addContractComment(
  commentForm: AddContractCommentForm,
  user: User,
  connectedDatabase?: DatabaseSync
): number {
  const rightNow = new Date()

  let commentDate: number
  let commentTime: number | undefined

  if (commentForm.commentDateString === undefined) {
    commentDate = dateToInteger(rightNow)
    commentTime = dateToTimeInteger(rightNow)
  } else {
    commentDate = dateStringToInteger(commentForm.commentDateString)
    commentTime = timeStringToInteger(
      commentForm.commentTimeString as TimeString
    )
  }

  const database = connectedDatabase ?? getDatabaseConnection()
  const commentTypeId = getValidCommentTypeId(
    commentForm.commentTypeId,
    'canCommentOnContracts',
    database
  )

  const result = database
    .prepare(/* sql */ `
      INSERT INTO
        ContractComments (
          contractId,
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
      commentForm.contractId,
      commentTypeId,
      commentDate,
      commentTime ?? 0,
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
          ContractComments
        WHERE
          contractCommentId = ?
      `)
      .get(result.lastInsertRowid)

    createAuditLogEntries(
      {
        mainRecordId: commentForm.contractId,
        mainRecordType: 'contract',
        recordIndex: String(result.lastInsertRowid),
        updateTable: 'ContractComments'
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
