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

export type UpdateForm = {
  comment: string
  commentTypeId?: number | string
  commentDateString: DateString
  commentTimeString: TimeString
  contractCommentId: number | string
}

export default function updateContractComment(
  commentForm: UpdateForm,
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  const database = connectedDatabase ?? getDatabaseConnection()
  const commentTypeId = getValidCommentTypeId(
    commentForm.commentTypeId,
    'canCommentOnContracts',
    database
  )

  const recordBefore = isAuditLoggingEnabled
    ? database
        .prepare(/* sql */ `
          SELECT
            *
          FROM
            ContractComments
          WHERE
            contractCommentId = ?
            AND recordDelete_timeMillis IS NULL
        `)
        .get(commentForm.contractCommentId)
    : undefined

  const result = database
    .prepare(/* sql */ `
      UPDATE ContractComments
      SET
        commentDate = ?,
        commentTime = ?,
        commentTypeId = ?,
        comment = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND contractCommentId = ?
    `)
    .run(
      dateStringToInteger(commentForm.commentDateString),
      timeStringToInteger(commentForm.commentTimeString),
      commentTypeId,
      commentForm.comment,
      user.username,
      Date.now(),
      commentForm.contractCommentId
    )

  if (
    isAuditLoggingEnabled &&
    recordBefore !== undefined &&
    result.changes > 0
  ) {
    const parentId = (recordBefore as Record<string, unknown>)
      .contractId as number

    const recordAfter = database
      .prepare(/* sql */ `
        SELECT
          *
        FROM
          ContractComments
        WHERE
          contractCommentId = ?
      `)
      .get(commentForm.contractCommentId)

    const differences = getObjectDifference(recordBefore, recordAfter)

    if (differences.length > 0) {
      createAuditLogEntries(
        {
          mainRecordId: parentId,
          mainRecordType: 'contract',
          recordIndex: commentForm.contractCommentId,
          updateTable: 'ContractComments'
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
