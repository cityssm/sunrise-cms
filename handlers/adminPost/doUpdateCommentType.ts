import type { Request, Response } from 'express'

import updateCommentType from '../../database/updateCommentType.js'
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js'
import { toBoolean } from '../../helpers/data.helpers.js'
import type { CommentType } from '../../types/record.types.js'

export type DoUpdateCommentTypeResponse = {
  commentTypes: CommentType[]
  success: boolean
}

export default function handler(
  request: Request<
    unknown,
    unknown,
    {
      canCommentOnBurialSites?: string
      canCommentOnContracts?: string
      canCommentOnFuneralHomes?: string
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
    {
      canCommentOnBurialSites: toBoolean(request.body.canCommentOnBurialSites),
      canCommentOnContracts: toBoolean(request.body.canCommentOnContracts),
      canCommentOnFuneralHomes: toBoolean(
        request.body.canCommentOnFuneralHomes
      ),
      canCommentOnWorkOrders: toBoolean(request.body.canCommentOnWorkOrders)
    },
    request.session.user as User
  )

  response.json({
    commentTypes: getCachedCommentTypes(),
    success
  })
}
