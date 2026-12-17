import type { Request, Response } from 'express'

import addCommentType from '../../database/addCommentType.js'
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js'
import { toBoolean } from '../../helpers/data.helpers.js'
import type { CommentType } from '../../types/record.types.js'

export type DoAddCommentTypeResponse = {
  commentTypeId: number
  commentTypes: CommentType[]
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
      orderNumber?: number | string
    }
  >,
  response: Response<DoAddCommentTypeResponse>
): void {
  const commentTypeId = addCommentType(
    request.body.commentType,
    {
      canCommentOnBurialSites: toBoolean(request.body.canCommentOnBurialSites),
      canCommentOnContracts: toBoolean(request.body.canCommentOnContracts),
      canCommentOnFuneralHomes: toBoolean(
        request.body.canCommentOnFuneralHomes
      ),
      canCommentOnWorkOrders: toBoolean(request.body.canCommentOnWorkOrders)
    },
    request.body.orderNumber ?? -1,
    request.session.user as User
  )

  response.json({
    commentTypeId,
    commentTypes: getCachedCommentTypes()
  })
}
