import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import type { Request, Response } from 'express'

import getFuneralHomeComments from '../../database/getFuneralHomeComments.js'
import updateFuneralHomeComment, {
  type UpdateFuneralHomeCommentForm
} from '../../database/updateFuneralHomeComment.js'
import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'
import type { FuneralHomeComment } from '../../types/record.types.js'

const debug = debuglog(
  `${DEBUG_NAMESPACE}:handlers:funeralHomes:doUpdateFuneralHomeComment`
)

export type DoUpdateFuneralHomeCommentResponse =
  | { errorMessage: string; success: false }
  | { funeralHomeComments: FuneralHomeComment[]; success: true }

export default function handler(
  request: Request<
    unknown,
    unknown,
    UpdateFuneralHomeCommentForm & { funeralHomeId: string }
  >,
  response: Response<DoUpdateFuneralHomeCommentResponse>
): void {
  let database: DatabaseSync | undefined

  try {
    database = getDatabaseConnection()

    const success = updateFuneralHomeComment(
      request.body,
      request.session.user as User,
      database
    )

    if (!success) {
      response
        .status(400)
        .json({ errorMessage: 'Comment not found', success: false })
      return
    }

    response.json({
      success,
      funeralHomeComments: getFuneralHomeComments(
        request.body.funeralHomeId,
        database
      )
    })
  } catch (error) {
    debug(JSON.stringify(error, undefined, 2))

    response
      .status(500)
      .json({ errorMessage: 'Database error', success: false })
  } finally {
    database?.close()
  }
}
