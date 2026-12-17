import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import type { Request, Response } from 'express'

import getContracts from '../../database/getContracts.js'
import getFuneralHome from '../../database/getFuneralHome.js'
import getWorkOrders from '../../database/getWorkOrders.js'
import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:handlers:funeralHomes:view`)

export default async function handler(
  request: Request<{ funeralHomeId: string }>,
  response: Response
): Promise<void> {
  let database: DatabaseSync | undefined

  try {
    database = getDatabaseConnection()

    const funeralHome = getFuneralHome(
      request.params.funeralHomeId,
      request.session.user?.userProperties.canUpdateContracts,
      database
    )

    if (funeralHome === undefined) {
      response.redirect(
        `${getConfigProperty('reverseProxy.urlPrefix')}/funeral-homes/?error=funeralHomeIdNotFound`
      )
      return
    }

    const contracts = await getContracts(
      {
        funeralHomeId: funeralHome.funeralHomeId,
        funeralTime: 'upcoming'
      },
      {
        limit: -1,
        offset: 0,

        orderBy: 'c.funeralDate, c.funeralTime, c.contractId',

        includeFees: false,
        includeInterments: true,
        includeTransactions: false
      },
      database
    )

    const relatedOpenWorkOrders = await getWorkOrders(
      {
        funeralHomeId: funeralHome.funeralHomeId,
        workOrderOpenStatus: 'open'
      },
      {
        limit: -1,
        offset: 0,

        includeBurialSites: true,
        includeComments: false,
        includeMilestones: true
      },
      database
    )

    const commentTypes = getCachedCommentTypes().filter(
      (commentType) => commentType.canCommentOnFuneralHomes
    )

    response.render('funeral-homes/view', {
      headTitle: funeralHome.funeralHomeName,

      funeralHome,
      isEdit: false,

      contracts: contracts.contracts,
      commentTypes,
      relatedOpenWorkOrders: relatedOpenWorkOrders.workOrders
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
