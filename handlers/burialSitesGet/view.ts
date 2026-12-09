import type { Request, Response } from 'express'

import getBurialSite from '../../database/getBurialSite.js'
import getWorkOrders from '../../database/getWorkOrders.js'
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
  const workOrdersResult = isBurialSiteDeleted
    ? { workOrders: [] }
    : await getWorkOrders(
        {
          burialSiteId: burialSite.burialSiteId,
          workOrderOpenStatus: 'open'
        },
        {
          limit: -1,
          offset: 0,

          includeBurialSites: true,
          includeComments: false,
          includeMilestones: true
        }
      )
  const relatedOpenWorkOrders = workOrdersResult.workOrders

  response.render('burial-sites/view', {
    headTitle: burialSite.burialSiteName,

    burialSite,
    relatedOpenWorkOrders
  })

  if (!isBurialSiteDeleted) {
    response.on('finish', () => {
      getNextBurialSiteId(burialSite.burialSiteId)
      getPreviousBurialSiteId(burialSite.burialSiteId)
    })
  }
}
