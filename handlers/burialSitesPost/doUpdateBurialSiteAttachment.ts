import type { Request, Response } from 'express'

import getBurialSite from '../../database/getBurialSite.js'
import getBurialSiteAttachment from '../../database/getBurialSiteAttachment.js'
import getBurialSiteAttachments from '../../database/getBurialSiteAttachments.js'
import updateBurialSiteAttachment from '../../database/updateBurialSiteAttachment.js'
import type { BurialSiteAttachment } from '../../types/record.types.js'

export type UpdateBurialSiteAttachmentForm = {
  burialSiteAttachmentId: string

  attachmentDetails?: string
  attachmentTitle?: string

  isThumbnail?: string
}

export type DoUpdateBurialSiteAttachmentResponse =
  | {
      success: false

      errorMessage: string
    }
  | {
      success: true

      burialSiteAttachments: BurialSiteAttachment[]
    }

export default async function handler(
  request: Request<unknown, unknown, UpdateBurialSiteAttachmentForm>,
  response: Response<DoUpdateBurialSiteAttachmentResponse>
): Promise<void> {
  const burialSiteAttachmentId = Math.trunc(
    Number(request.body.burialSiteAttachmentId)
  )

  const attachment = getBurialSiteAttachment(burialSiteAttachmentId)
  if (attachment === undefined) {
    response.json({
      success: false,

      errorMessage: 'Attachment not found.'
    })
    return
  }

  const burialSiteId = attachment.burialSiteId as number

  const burialSite = await getBurialSite(burialSiteId)
  if (burialSite === undefined) {
    response.json({
      success: false,

      errorMessage: 'Burial site not found.'
    })
    return
  }

  try {
    const success = updateBurialSiteAttachment(
      burialSiteAttachmentId,
      {
        attachmentDetails: request.body.attachmentDetails ?? '',
        attachmentTitle: request.body.attachmentTitle ?? '',

        isThumbnail: request.body.isThumbnail ?? ''
      },
      request.session.user as User
    )

    if (!success) {
      response.json({
        success: false,

        errorMessage: 'Failed to update attachment.'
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
      success: false,

      errorMessage: (error as Error).message
    })
  }
}
