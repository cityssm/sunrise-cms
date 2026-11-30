import type { Request, Response } from 'express'

import getBurialSite from '../../database/getBurialSite.js'
import {
  getNextBurialSiteId,
  getPreviousBurialSiteId
} from '../../helpers/burialSites.helpers.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'

export default async function handler(
  request: Request<{ burialSiteId: string }>,
  response: Response
): Promise<void> {
  const burialSite = await getBurialSite(
    request.params.burialSiteId,
    request.session.user?.userProperties.canUpdateCemeteries
  )

  if (burialSite === undefined) {
    response.redirect(
      `${getConfigProperty('reverseProxy.urlPrefix')}/burial-sites/?error=burialSiteIdNotFound`
    )
    return
  }

  const isBurialSiteDeleted = burialSite.recordDelete_timeMillis !== null

  response.render('burial-sites/view', {
    headTitle: burialSite.burialSiteName,

    burialSite
  })

  if (!isBurialSiteDeleted) {
    response.on('finish', () => {
      getNextBurialSiteId(burialSite.burialSiteId)
      getPreviousBurialSiteId(burialSite.burialSiteId)
    })
  }
}
