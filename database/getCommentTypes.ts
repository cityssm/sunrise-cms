import type { DatabaseSync } from 'node:sqlite'

import { getDatabaseConnection } from '../helpers/database.helpers.js'
import type { CommentType } from '../types/record.types.js'

import updateRecordOrderNumber from './updateRecordOrderNumber.js'

export default function getCommentTypes(
  shouldIncludeDeletedRecords = false,
  connectedDatabase?: DatabaseSync
): CommentType[] {
  const database = connectedDatabase ?? getDatabaseConnection()

  const shouldUpdateOrderNumbers = !shouldIncludeDeletedRecords

  const commentTypes = database
    .prepare(/* sql */ `
      SELECT
        commentTypeId,
        commentType,
        canCommentOnBurialSites,
        canCommentOnFuneralHomes,
        canCommentOnContracts,
        canCommentOnWorkOrders,
        orderNumber
      FROM
        CommentTypes
        ${shouldIncludeDeletedRecords
          ? ''
          : ' WHERE recordDelete_timeMillis IS NULL '}
      ORDER BY
        orderNumber,
        commentType,
        commentTypeId
    `)
    .all() as unknown as CommentType[]

  if (shouldUpdateOrderNumbers) {
    let expectedOrderNumber = -1

    for (const commentType of commentTypes) {
      expectedOrderNumber += 1

      if (commentType.orderNumber === expectedOrderNumber) {
        continue
      }

      updateRecordOrderNumber(
        'CommentTypes',
        commentType.commentTypeId,
        expectedOrderNumber,
        database
      )

      commentType.orderNumber = expectedOrderNumber
    }
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  return commentTypes
}
