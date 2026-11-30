import type { Request, Response } from 'express'

import { getCachedBurialSiteStatuses } from '../../helpers/cache/burialSiteStatuses.cache.js'
import { getCachedBurialSiteTypes } from '../../helpers/cache/burialSiteTypes.cache.js'
import { getCachedCemeteries } from '../../helpers/cache/cemeteries.cache.js'
import { i18next } from '../../helpers/i18n.helpers.js'

export default function handler(request: Request, response: Response): void {
  let { error } = request.query

  // eslint-disable-next-line @typescript-eslint/switch-exhaustiveness-check
  switch (error) {
    case 'burialSiteIdNotFound': {
      error = 'Burial Site ID not found.'

      break
    }

    case 'noNextBurialSiteIdFound': {
      error = 'No next Burial Site ID found.'

      break
    }

    case 'noPreviousBurialSiteIdFound': {
      error = 'No previous Burial Site ID found.'

      break
    }
  }

  const cemeteries = getCachedCemeteries()
  const burialSiteTypes = getCachedBurialSiteTypes()
  const burialSiteStatuses = getCachedBurialSiteStatuses()

  response.render('burial-sites/search', {
    headTitle: i18next.t('cemeteries.burialSiteSearch', {
      lng: response.locals.lng
    }),

    burialSiteStatuses,
    burialSiteTypes,
    cemeteries,

    burialSiteStatusId: request.query.burialSiteStatusId,
    burialSiteTypeId: request.query.burialSiteTypeId,
    cemeteryId: request.query.cemeteryId,

    error
  })
}
