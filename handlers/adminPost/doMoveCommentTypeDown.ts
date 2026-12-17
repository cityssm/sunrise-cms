import type { Request, Response } from 'express'

import {
  moveRecordDown,
  moveRecordDownToBottom
} from '../../database/moveRecord.js'
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js'
import type { CommentType } from '../../types/record.types.js'

export type DoMoveCommentTypeDownResponse = {
  commentTypes: CommentType[]
  success: boolean
}

export default function handler(
  request: Request<
    unknown,
    unknown,
    { commentTypeId: string; moveToEnd: '0' | '1' }
  >,
  response: Response<DoMoveCommentTypeDownResponse>
): void {
  const success =
    request.body.moveToEnd === '1'
      ? moveRecordDownToBottom('CommentTypes', request.body.commentTypeId)
      : moveRecordDown('CommentTypes', request.body.commentTypeId)

  response.json({
    commentTypes: getCachedCommentTypes(),
    success
  })
}
