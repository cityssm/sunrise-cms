import type { Request, Response } from 'express'

import { moveRecordUp, moveRecordUpToTop } from '../../database/moveRecord.js'
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js'
import type { CommentType } from '../../types/record.types.js'

export type DoMoveCommentTypeUpResponse = {
  commentTypes: CommentType[]
  success: boolean
}

export default function handler(
  request: Request<
    unknown,
    unknown,
    { commentTypeId: string; moveToEnd: '0' | '1' }
  >,
  response: Response<DoMoveCommentTypeUpResponse>
): void {
  const success =
    request.body.moveToEnd === '1'
      ? moveRecordUpToTop('CommentTypes', request.body.commentTypeId)
      : moveRecordUp('CommentTypes', request.body.commentTypeId)

  response.json({
    commentTypes: getCachedCommentTypes(),
    success
  })
}
