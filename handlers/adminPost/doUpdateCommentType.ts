import type { Request, Response } from 'express'

import updateCommentType from '../../database/updateCommentType.js'
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js'
import type { CommentType } from '../../types/record.types.js'

export type DoUpdateCommentTypeResponse = {
  commentTypes: CommentType[]
  success: boolean
}

function toBoolean(value: unknown): boolean {
  return value === '1' || value === 1 || value === true
}

export default function handler(
  request: Request<
    unknown,
    unknown,
    {
      canCommentOnBurialSites?: string
      canCommentOnFuneralHomes?: string
      canCommentOnContracts?: string
      canCommentOnWorkOrders?: string
      commentType: string
      commentTypeId: string
    }
  >,
  response: Response<DoUpdateCommentTypeResponse>
): void {
  const success = updateCommentType(
    request.body.commentTypeId,
    request.body.commentType,
    toBoolean(request.body.canCommentOnBurialSites),
    toBoolean(request.body.canCommentOnFuneralHomes),
    toBoolean(request.body.canCommentOnContracts),
    toBoolean(request.body.canCommentOnWorkOrders),
    request.session.user as User
  )

  response.json({
    commentTypes: getCachedCommentTypes(),
    success
  })
}
