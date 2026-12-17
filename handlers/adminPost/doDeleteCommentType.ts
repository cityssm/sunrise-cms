import type { Request, Response } from 'express'

import { deleteRecord } from '../../database/deleteRecord.js'
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js'
import type { CommentType } from '../../types/record.types.js'

export type DoDeleteCommentTypeResponse = {
  commentTypes: CommentType[]
  success: boolean
}

export default function handler(
  request: Request<unknown, unknown, { commentTypeId: string }>,
  response: Response<DoDeleteCommentTypeResponse>
): void {
  const success = deleteRecord(
    'CommentTypes',
    request.body.commentTypeId,
    request.session.user as User
  )

  response.json({
    commentTypes: getCachedCommentTypes(),
    success
  })
}
