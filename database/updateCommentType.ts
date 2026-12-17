import type { DatabaseSync } from 'node:sqlite'

import getObjectDifference from '@cityssm/object-difference'

import { clearCacheByTableName } from '../helpers/cache.helpers.js'
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'

export default function updateCommentType(
  commentTypeId: number | string,
  commentType: string,
  canComment: {
    canCommentOnBurialSites: boolean
    canCommentOnFuneralHomes: boolean
    canCommentOnContracts: boolean
    canCommentOnWorkOrders: boolean
  },
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  const database = connectedDatabase ?? getDatabaseConnection()

  const recordBefore = isAuditLoggingEnabled
    ? database
        .prepare(/* sql */ `
          SELECT
            *
          FROM
            CommentTypes
          WHERE
            commentTypeId = ?
            AND recordDelete_timeMillis IS NULL
        `)
        .get(commentTypeId)
    : undefined

  const result = database
    .prepare(/* sql */ `
      UPDATE CommentTypes
      SET
        commentType = ?,
        canCommentOnBurialSites = ?,
        canCommentOnFuneralHomes = ?,
        canCommentOnContracts = ?,
        canCommentOnWorkOrders = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND commentTypeId = ?
    `)
    .run(
      commentType,
      canComment.canCommentOnBurialSites ? 1 : 0,
      canComment.canCommentOnFuneralHomes ? 1 : 0,
      canComment.canCommentOnContracts ? 1 : 0,
      canComment.canCommentOnWorkOrders ? 1 : 0,
      user.username,
      Date.now(),
      commentTypeId
    )

  if (isAuditLoggingEnabled && result.changes > 0) {
    const recordAfter = database
      .prepare(/* sql */ `
        SELECT
          *
        FROM
          CommentTypes
        WHERE
          commentTypeId = ?
      `)
      .get(commentTypeId)

    const differences = getObjectDifference(recordBefore, recordAfter)

    if (differences.length > 0) {
      createAuditLogEntries(
        {
          mainRecordId: commentTypeId,
          mainRecordType: 'commentType',
          updateTable: 'CommentTypes'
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

  clearCacheByTableName('CommentTypes')

  return result.changes > 0
}
