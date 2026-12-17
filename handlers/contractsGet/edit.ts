import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import type { Request, Response } from 'express'

import getBurialSiteDirectionsOfArrival, {
  defaultDirectionsOfArrival
} from '../../database/getBurialSiteDirectionsOfArrival.js'
import getContract from '../../database/getContract.js'
import getFuneralDirectorNamesByFuneralHomeId from '../../database/getFuneralDirectorNamesByFuneralHomeId.js'
import getFuneralHomes from '../../database/getFuneralHomes.js'
import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { getCachedBurialSiteStatuses } from '../../helpers/cache/burialSiteStatuses.cache.js'
import { getCachedBurialSiteTypes } from '../../helpers/cache/burialSiteTypes.cache.js'
import { getCachedCemeteries } from '../../helpers/cache/cemeteries.cache.js'
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js'
import { getCachedCommittalTypes } from '../../helpers/cache/committalTypes.cache.js'
import {
  getCachedContractTypePrintsById,
  getCachedContractTypes
} from '../../helpers/cache/contractTypes.cache.js'
import { getCachedIntermentContainerTypes } from '../../helpers/cache/intermentContainerTypes.cache.js'
import { getCachedIntermentDepths } from '../../helpers/cache/intermentDepths.cache.js'
import { getCachedPaymentTypes } from '../../helpers/cache/paymentTypes.cache.js'
import { getCachedServiceTypes } from '../../helpers/cache/serviceTypes.cache.js'
import { getCachedWorkOrderMilestoneTypes } from '../../helpers/cache/workOrderMilestoneTypes.cache.js'
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js'
import { getCachedWorkOrderTypes } from '../../helpers/cache/workOrderTypes.cache.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'
import { i18next } from '../../helpers/i18n.helpers.js'
import { getWorkOrderWorkDayRanges } from '../../helpers/settings.helpers.js'
import {
  getUpcomingStatHolidays,
  getWorkOrderStatHolidaySettings
} from '../../helpers/statHolidays.helpers.js'
import { canUserUpdateWorkOrders } from '../../helpers/user.helpers.js'
import { doesUserHaveConsignoCloudAccess } from '../../integrations/consignoCloud/helpers.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:handlers:contracts:edit`)

export default async function handler(
  request: Request<{ contractId: string }>,
  response: Response
): Promise<void> {
  let database: DatabaseSync | undefined

  try {
    database = getDatabaseConnection()

    const contract = await getContract(request.params.contractId, database)

    if (contract === undefined) {
      response.redirect(
        `${getConfigProperty(
          'reverseProxy.urlPrefix'
        )}/contracts/?error=contractIdNotFound`
      )
      return
    }

    const contractTypePrints = getCachedContractTypePrintsById(
      contract.contractTypeId
    )

    const hasConsignoCloudAccess = doesUserHaveConsignoCloudAccess(
      request.session.user
    )

    /*
     * Contract Drop Lists
     */

    const contractTypes = getCachedContractTypes()
    const funeralHomes = getFuneralHomes(database)
    const committalTypes = getCachedCommittalTypes()
    const intermentContainerTypes = getCachedIntermentContainerTypes()
    const intermentDepths = getCachedIntermentDepths()
    const paymentTypes = getCachedPaymentTypes()
    const serviceTypes = getCachedServiceTypes()
    const commentTypes = getCachedCommentTypes().filter(
      (commentType) => commentType.canCommentOnContracts
    )

    /*
     * Burial Site Drop Lists
     */

    const burialSiteStatuses = getCachedBurialSiteStatuses()
    const burialSiteTypes = getCachedBurialSiteTypes()
    const cemeteries = getCachedCemeteries()

    const burialSiteDirectionsOfArrival =
      contract.burialSiteId === undefined || contract.burialSiteId === null
        ? defaultDirectionsOfArrival
        : getBurialSiteDirectionsOfArrival(contract.burialSiteId, database)

    /*
     * Funeral Director Suggestions
     */

    const funeralDirectorNames =
      contract.funeralHomeId === null
        ? []
        : getFuneralDirectorNamesByFuneralHomeId(
            contract.funeralHomeId,
            database
          )

    /*
     * Work Order Drop Lists
     */

    const canUpdateWorkOrders = canUserUpdateWorkOrders(request)

    const workOrderTypes = canUpdateWorkOrders ? getCachedWorkOrderTypes() : []
    const workOrderStatuses = canUpdateWorkOrders
      ? getCachedWorkOrderStatuses()
      : []
    const workOrderMilestoneTypes = canUpdateWorkOrders
      ? getCachedWorkOrderMilestoneTypes()
      : []
    const workOrderWorkDayRanges = getWorkOrderWorkDayRanges()
    const workOrderStatHolidayDateStrings = getUpcomingStatHolidays(
      getWorkOrderStatHolidaySettings()
    ).map((holiday) => holiday.dateString)

    response.render('contracts/edit', {
      headTitle: i18next.t('contracts.contractUpdate', {
        lng: response.locals.lng
      }),

      contract,

      contractTypePrints,
      userHasConsignoCloudAccess: hasConsignoCloudAccess,

      committalTypes,
      contractTypes,
      funeralHomes,
      intermentContainerTypes,
      intermentDepths,
      paymentTypes,
      serviceTypes,
      commentTypes,

      burialSiteStatuses,
      burialSiteTypes,
      cemeteries,

      burialSiteDirectionsOfArrival,

      funeralDirectorNames,

      workOrderMilestoneTypes,
      workOrderStatHolidayDateStrings,
      workOrderStatuses,
      workOrderTypes,
      workOrderWorkDayRanges,

      isCreate: false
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
