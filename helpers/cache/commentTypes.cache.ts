import type { DatabaseSync } from 'node:sqlite'

import getCommentTypesFromDatabase from '../../database/getCommentTypes.js'
import type { CommentType } from '../../types/record.types.js'

const cache: {
  commentTypes: CommentType[] | undefined
} = {
  commentTypes: undefined
}

export function getCachedCommentTypes(
  shouldIncludeDeletedRecords = false,
  connectedDatabase?: DatabaseSync
): CommentType[] {
  if (shouldIncludeDeletedRecords) {
    return getCommentTypesFromDatabase(
      shouldIncludeDeletedRecords,
      connectedDatabase
    )
  }

  cache.commentTypes ??= getCommentTypesFromDatabase(
    shouldIncludeDeletedRecords,
    connectedDatabase
  )

  return cache.commentTypes
}

export function clearCommentTypesCache(): void {
  cache.commentTypes = undefined
}
