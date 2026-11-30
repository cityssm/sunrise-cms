import type { Request, Response } from 'express'

import getPreviousFuneralHomeId from '../../database/getPreviousFuneralHomeId.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'

export default function handler(
  request: Request<{ funeralHomeId: string }>,
  response: Response
): void {
  const funeralHomeId = Math.trunc(Number(request.params.funeralHomeId))

  const previousFuneralHomeId = getPreviousFuneralHomeId(funeralHomeId)

  if (previousFuneralHomeId === undefined) {
    response.redirect(
      `${getConfigProperty(
        'reverseProxy.urlPrefix'
      )}/funeral-homes/?error=noPreviousFuneralHomeIdFound`
    )
    return
  }

  response.redirect(
    `${getConfigProperty(
      'reverseProxy.urlPrefix'
    )}/funeral-homes/${previousFuneralHomeId.toString()}`
  )
}
