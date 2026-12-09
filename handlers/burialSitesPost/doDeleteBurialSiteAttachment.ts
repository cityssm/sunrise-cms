import type { Request, Response } from 'express'

import { deleteRecord } from '../../database/deleteRecord.js'
import getBurialSite from '../../database/getBurialSite.js'
import getBurialSiteAttachment from '../../database/getBurialSiteAttachment.js'
import getBurialSiteAttachments from '../../database/getBurialSiteAttachments.js'
import type { BurialSiteAttachment } from '../../types/record.types.js'

export type DeleteBurialSiteAttachmentForm = {
  burialSiteAttachmentId: string
}

export type DoDeleteBurialSiteAttachmentResponse =
  | {
      success: false

      errorMessage: string
    }
  | {
      success: true

      burialSiteAttachments: BurialSiteAttachment[]
    }

export default async function handler(
  request: Request<unknown, unknown, DeleteBurialSiteAttachmentForm>,
  response: Response<DoDeleteBurialSiteAttachmentResponse>
): Promise<void> {
  const burialSiteAttachmentId = Math.trunc(
    Number(request.body.burialSiteAttachmentId)
  )

  const attachment = getBurialSiteAttachment(burialSiteAttachmentId)

  if (attachment === undefined) {
    response.json({
      errorMessage: 'Attachment not found.',
      success: false
    })
    return
  }

  const burialSiteId = attachment.burialSiteId as number

  const burialSite = await getBurialSite(burialSiteId)
  if (burialSite === undefined) {
    response.json({
      errorMessage: 'Burial site not found.',
      success: false
    })
    return
  }

  try {
    const success = deleteRecord(
      'BurialSiteAttachments',
      burialSiteAttachmentId,
      request.session.user as User
    )

    if (!success) {
      response.json({
        errorMessage: 'Failed to delete attachment.',
        success: false
      })
      return
    }

    const burialSiteAttachments = getBurialSiteAttachments(burialSiteId)

    response.json({
      success: true,

      burialSiteAttachments
    })
  } catch (error) {
    response.json({
      errorMessage: (error as Error).message,
      success: false
    })
  }
}
