import type { Request, Response } from 'express'

import getBurialSite from '../../database/getBurialSite.js'
import getWorkOrders from '../../database/getWorkOrders.js'
import { getCachedBurialSiteStatuses } from '../../helpers/cache/burialSiteStatuses.cache.js'
import { getCachedBurialSiteTypes } from '../../helpers/cache/burialSiteTypes.cache.js'
import { getCachedCemeteries } from '../../helpers/cache/cemeteries.cache.js'
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'

export default async function handler(
  request: Request<{ burialSiteId: string }>,
  response: Response
): Promise<void> {
  const burialSite = await getBurialSite(request.params.burialSiteId)

  if (burialSite === undefined) {
    response.redirect(
      `${getConfigProperty('reverseProxy.urlPrefix')}/burial-sites/?error=burialSiteIdNotFound`
    )
    return
  }

  const cemeteries = getCachedCemeteries()
  const burialSiteTypes = getCachedBurialSiteTypes()
  const burialSiteStatuses = getCachedBurialSiteStatuses()
  const commentTypes = getCachedCommentTypes().filter(
    (commentType) => commentType.canCommentOnBurialSites
  )
  const relatedOpenWorkOrders = await getWorkOrders(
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

  response.render('burial-sites/edit', {
    headTitle: burialSite.burialSiteName,

    burialSite,
    isCreate: false,
    relatedOpenWorkOrders,

    burialSiteStatuses,
    commentTypes,
    burialSiteTypes,
    cemeteries
  })
}
