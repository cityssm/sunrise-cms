import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import type { Request, Response } from 'express'

import addFuneralHomeComment, {
  type AddFuneralHomeCommentForm
} from '../../database/addFuneralHomeComment.js'
import getFuneralHomeComments from '../../database/getFuneralHomeComments.js'
import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'
import type { FuneralHomeComment } from '../../types/record.types.js'

const debug = debuglog(
  `${DEBUG_NAMESPACE}:handlers:funeralHomes:doAddFuneralHomeComment`
)

export type DoAddFuneralHomeCommentResponse =
  | { errorMessage: string; success: false }
  | { funeralHomeComments: FuneralHomeComment[]; success: true }

export default function handler(
  request: Request<unknown, unknown, AddFuneralHomeCommentForm>,
  response: Response<DoAddFuneralHomeCommentResponse>
): void {
  let database: DatabaseSync | undefined

  try {
    database = getDatabaseConnection()

    addFuneralHomeComment(request.body, request.session.user as User, database)

    response.json({
      success: true,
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
