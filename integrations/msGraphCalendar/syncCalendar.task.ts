/* eslint-disable no-await-in-loop */
import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import MsGraphMailApi, {
  type MsGraphEventLocation,
  type MsGraphSyncEvent,
  MsGraphEventBuilder
} from '@cityssm/ms-graph-mail'
import { daysToMillis, millisecondsInOneHour } from '@cityssm/to-millis'
import {
  type DateString,
  dateStringToDate,
  dateToString
} from '@cityssm/utils-datetime'

import getBurialSite from '../../database/getBurialSite.js'
import getCemeteries from '../../database/getCemeteries.js'
import getContracts from '../../database/getContracts.js'
import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { getAppUrl } from '../../helpers/app.helpers.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'
import type { BurialSite, Cemetery } from '../../types/record.types.js'

const debug = debuglog(
  `${DEBUG_NAMESPACE}:integrations:msGraphCalendar:syncCalendar`
)

const transactionIdPrefix = 'sunrise-cms'

const { timeZone } = new Intl.DateTimeFormat().resolvedOptions()

async function syncCalendar() {
  const apiConfig = getConfigProperty('integrations.msGraphCalendar.apiConfig')

  if (apiConfig === undefined) {
    debug('API configuration is not defined.')
    return
  }

  let database: DatabaseSync | undefined

  const events: MsGraphSyncEvent[] = []

  try {
    database = getDatabaseConnection(true)

    // Get all contracts with service dates on and after 60 days in the past.

    const sixtyDaysAgo = new Date(Date.now() - daysToMillis(60))

    const sixtyDaysAgoString = dateToString(sixtyDaysAgo)

    const contracts = await getContracts(
      {
        funeralDateStringOnOrAfter: sixtyDaysAgoString
      },
      {
        limit: -1,
        offset: 0,

        includeInterments: true,
        includeServiceTypes: true
      },
      database
    )

    debug(`Retrieved ${contracts.contracts.length} contracts for syncing.`)

    const cemeteryCache = new Map<number, Cemetery>()

    if (contracts.contracts.length > 0) {
      const cachedCemeteries = getCemeteries(undefined, database)

      for (const cemetery of cachedCemeteries) {
        cemeteryCache.set(cemetery.cemeteryId as number, cemetery)
      }
    }

    // Format contracts for syncing

    for (const contract of contracts.contracts) {
      // Transform contract into MsGraphSyncEvent and push to events array

      const startDate = dateStringToDate(
        contract.funeralDateString as DateString,
        contract.funeralTimeString
      ) as Date

      const subjectPieces: string[] = Array.from(
        contract.contractInterments ?? [],
        (interment) =>
          `${interment.deceasedName} (${interment.intermentContainerType ?? 'No Container'}${(interment.intermentDepth ?? '') === '' ? '' : ` - ${interment.intermentDepth}`})`
      )

      const contractUrl = getAppUrl() + `/contracts/${contract.contractId}`

      const eventBuilder = new MsGraphEventBuilder()
        .withStartDate(startDate, timeZone)
        .withSubject(subjectPieces.join(', '))
        .withBody(`Contract URL: ${contractUrl}`)
        .withTransactionId(`contract:${contract.contractId}`)

      if (contract.funeralTime === null) {
        const endDate = new Date(startDate)
        endDate.setDate(startDate.getDate() + 1)

        eventBuilder.withEndDate(endDate, timeZone).isAllDay(true)
      } else {
        const endDate = new Date(startDate.getTime() + millisecondsInOneHour)
        eventBuilder.withEndDate(endDate, timeZone)
      }

      for (const serviceType of contract.contractServiceTypes ?? []) {
        eventBuilder.addCategory(serviceType.serviceType)
      }

      if (
        contract.burialSiteId !== null &&
        contract.burialSiteId !== undefined
      ) {
        const burialSite = (await getBurialSite(
          contract.burialSiteId,
          true,
          database
        )) as BurialSite

        const url = getAppUrl() + `/burial-sites/${burialSite.burialSiteId}`

        const burialSiteLocation: Partial<MsGraphEventLocation> = {
          displayName: burialSite.burialSiteName,
          locationUri: url
        }

        if (
          burialSite.burialSiteLatitude !== null &&
          burialSite.burialSiteLongitude !== null
        ) {
          burialSiteLocation.locationType = 'geoCoordinates'

          burialSiteLocation.coordinates = {
            accuracy: 0,
            latitude: burialSite.burialSiteLatitude,
            longitude: burialSite.burialSiteLongitude,

            altitude: 0,
            altitudeAccuracy: 0
          }
        }

        eventBuilder.addLocation(burialSiteLocation)

        if (
          burialSite.cemeteryId !== null &&
          cemeteryCache.has(burialSite.cemeteryId)
        ) {
          const cemetery = cemeteryCache.get(burialSite.cemeteryId) as Cemetery

          const cemeteryUrl = getAppUrl() + `/cemeteries/${cemetery.cemeteryId}`

          const cemeteryLocation: Partial<MsGraphEventLocation> = {
            displayName: cemetery.cemeteryName ?? '(No Cemetery Name)',
            locationUri: cemeteryUrl,

            address: {
              street: cemetery.cemeteryAddress1,
              city: cemetery.cemeteryCity,
              state: cemetery.cemeteryProvince,
              postalCode: cemetery.cemeteryPostalCode,
              countryOrRegion: ''
            }
          }

          if (
            cemetery.cemeteryLatitude !== null &&
            cemetery.cemeteryLongitude !== null
          ) {
            cemeteryLocation.coordinates = {
              accuracy: 0,
              latitude: cemetery.cemeteryLatitude,
              longitude: cemetery.cemeteryLongitude,

              altitude: 0,
              altitudeAccuracy: 0
            }
          }

          eventBuilder.addLocation(cemeteryLocation)
        }
      }

      events.push(eventBuilder.build() as MsGraphSyncEvent)
    }

    // Close database

    database.close()
    database = undefined

    // Sync events to Microsoft Graph Calendar

    const msGraph = new MsGraphMailApi(apiConfig)

    await msGraph.syncEvents({
      events,

      transactionIdPrefix,

      calendarId: getConfigProperty('integrations.msGraphCalendar.calendarId')
    })
  } catch (error) {
    debug('Error syncing calendar:', error)
  } finally {
    database?.close()
  }
}

await syncCalendar()
