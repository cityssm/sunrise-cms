import type { DatabaseSync } from 'node:sqlite'

type CommentAreaColumn =
  | 'canCommentOnBurialSites'
  | 'canCommentOnFuneralHomes'
  | 'canCommentOnContracts'
  | 'canCommentOnWorkOrders'

export function getValidCommentTypeId(
  commentTypeId: number | string | undefined,
  areaColumn: CommentAreaColumn,
  database: DatabaseSync
): number | null {
  const parsedCommentTypeId = Number(commentTypeId)

  if (!Number.isInteger(parsedCommentTypeId) || parsedCommentTypeId <= 0) {
    return null
  }

  const result = database
    .prepare(/* sql */ `
      SELECT
        commentTypeId
      FROM
        CommentTypes
      WHERE
        commentTypeId = ?
        AND ${areaColumn} = 1
        AND recordDelete_timeMillis IS NULL
    `)
    .get(parsedCommentTypeId) as { commentTypeId: number } | undefined

  return result?.commentTypeId ?? null
}
