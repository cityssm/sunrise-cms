/* eslint-disable @typescript-eslint/no-magic-numbers */
/* eslint-disable @typescript-eslint/no-restricted-types */

import { type DateString, dateToString } from '@cityssm/utils-datetime'
import type { Request, Response } from 'express'

import getWorkOrders from '../../database/getWorkOrders.js'
import type { WorkOrder, WorkOrderMilestone } from '../../types/record.types.js'

const millisecondsInOneHour = 60 * 60 * 1000
const maxFutureDaysToCheck = 30

export type TvWorkOrderMilestone = {
  isCompleted: boolean
  isOverdue: boolean
  workOrderMilestoneDateString: string
  workOrderMilestoneDescription: string
  workOrderMilestoneId: number
  workOrderMilestoneTimePeriodString?: string
  workOrderMilestoneTimeString?: string
  workOrderMilestoneType?: string | null
}

export type TvWorkOrder = {
  contracts: Array<{
    burialSiteName?: string
    cemeteryName?: string
    committalType?: string
    contractId: number
    contractNumber: string
    deceasedNames: string[]
    directionOfArrival?: string
    directionOfArrivalDescription?: string
    funeralDateString?: string
    funeralDirectorName?: string
    funeralHomeName?: string | null
    funeralTimePeriodString?: string
  }>
  hasOutstandingMilestones: boolean
  isCompleteAndClosed: boolean
  isRecentlyUpdated: boolean
  serviceDateTimeSortKey: string
  workOrderDescription?: string
  workOrderId: number
  workOrderMilestones: TvWorkOrderMilestone[]
  workOrderNumber?: string
  workOrderStatus?: string
}

export type WorkdayTvDataResponse = {
  generatedAtMillis: number
  hasTodayWorkdayDate: boolean
  incompletePastMilestonesCount: number
  relevantMilestoneTimeLengthMillis: number
  workdayDateLabel: string
  workdayDateString: DateString
  workOrders: TvWorkOrder[]
}

function getLocalDateFromDateString(dateString: string): Date {
  const [yearString, monthString, dayString] = dateString.split('-', 3)

  return new Date(
    Number(yearString),
    Number(monthString) - 1,
    Number(dayString),
    12
  )
}

function getMilestoneScheduledTimeMillis(
  milestone: WorkOrderMilestone
): number | undefined {
  if (
    milestone.workOrderMilestoneTime === undefined ||
    milestone.workOrderMilestoneTime === null ||
    milestone.workOrderMilestoneDateString === undefined
  ) {
    return undefined
  }

  const hour = Math.trunc(milestone.workOrderMilestoneTime / 100)
  const minute = milestone.workOrderMilestoneTime % 100

  const date = getLocalDateFromDateString(
    milestone.workOrderMilestoneDateString
  )

  date.setHours(hour, minute, 0, 0)

  return date.getTime()
}

function isMilestoneOverdue(
  milestone: WorkOrderMilestone,
  displayDateString: DateString,
  now: Date
): boolean {
  if (milestone.workOrderMilestoneCompletionDate !== null) {
    return false
  }

  const todayDateString = dateToString(now)

  if (displayDateString < todayDateString) {
    return true
  }

  if (displayDateString > todayDateString) {
    return false
  }

  const scheduledTimeMillis = getMilestoneScheduledTimeMillis(milestone)

  return (
    scheduledTimeMillis !== undefined &&
    scheduledTimeMillis + millisecondsInOneHour < now.getTime()
  )
}

function getWorkOrderLatestUpdateTimeMillis(
  workOrder: WorkOrder,
  milestones: WorkOrderMilestone[]
): number {
  let latestUpdate = workOrder.recordUpdate_timeMillis ?? 0

  for (const milestone of milestones) {
    latestUpdate = Math.max(
      latestUpdate,
      milestone.recordUpdate_timeMillis ?? 0
    )
  }

  return latestUpdate
}

function hasRemainingActivities(
  workOrders: WorkOrder[],
  workdayDateString: DateString
): boolean {
  for (const workOrder of workOrders) {
    if (
      workOrder.workOrderCloseDate !== null &&
      workOrder.workOrderCloseDate !== undefined
    ) {
      continue
    }

    const milestones = (workOrder.workOrderMilestones ?? []).filter(
      (milestone) =>
        milestone.workOrderMilestoneDateString === workdayDateString
    )

    if (
      milestones.length === 0 ||
      milestones.some(
        (milestone) => milestone.workOrderMilestoneCompletionDate === null
      )
    ) {
      return true
    }
  }

  return false
}

function countIncompletePastMilestones(
  workOrders: WorkOrder[],
  todayDateString: DateString
): number {
  let count = 0

  for (const workOrder of workOrders) {
    for (const milestone of workOrder.workOrderMilestones ?? []) {
      if (
        milestone.workOrderMilestoneCompletionDate === null &&
        milestone.workOrderMilestoneDateString !== undefined &&
        milestone.workOrderMilestoneDateString < todayDateString
      ) {
        count += 1
      }
    }
  }

  return count
}

function getWorkdayDateLabel(
  workdayDateString: DateString,
  todayDateString: DateString
): string {
  if (workdayDateString === todayDateString) {
    return 'Today'
  }

  const tomorrowDate = getLocalDateFromDateString(todayDateString)
  tomorrowDate.setDate(tomorrowDate.getDate() + 1)

  if (workdayDateString === dateToString(tomorrowDate)) {
    return 'Tomorrow'
  }

  return new Intl.DateTimeFormat('en-CA', {
    weekday: 'long'
  }).format(getLocalDateFromDateString(workdayDateString))
}

function toTvWorkOrders(
  workOrders: WorkOrder[],
  workdayDateString: DateString,
  now: Date
): TvWorkOrder[] {
  const refreshThresholdMillis = now.getTime() - millisecondsInOneHour

  return workOrders
    .map((workOrder) => {
      const dayMilestones = (workOrder.workOrderMilestones ?? []).filter(
        (milestone) =>
          milestone.workOrderMilestoneDateString === workdayDateString
      )

      const visibleMilestones = dayMilestones.filter((milestone) => {
        if (milestone.workOrderMilestoneCompletionDate === null) {
          return true
        }

        return (
          (milestone.recordUpdate_timeMillis ?? 0) >= refreshThresholdMillis
        )
      })

      const latestUpdateTimeMillis = getWorkOrderLatestUpdateTimeMillis(
        workOrder,
        dayMilestones
      )

      const hasOutstandingMilestones = dayMilestones.some(
        (milestone) => milestone.workOrderMilestoneCompletionDate === null
      )

      const isRecentlyUpdated = latestUpdateTimeMillis >= refreshThresholdMillis
      const isClosed =
        workOrder.workOrderCloseDate !== null &&
        workOrder.workOrderCloseDate !== undefined
      const isCompleteAndClosed = isClosed && !hasOutstandingMilestones
      const serviceDateTimeSortKey =
        (workOrder.workOrderContracts ?? [])
          .map((contract) => {
            const funeralDateString = contract.funeralDateString ?? ''

            if (funeralDateString === '') {
              return ''
            }

            const funeralTime = contract.funeralTime ?? 9999
            const funeralTimeString = `${funeralTime}`
              .padStart(4, '0')
              .slice(0, 4)

            return `${funeralDateString} ${funeralTimeString}`
          })
          .filter((sortKey) => sortKey !== '')
          .toSorted((sortKeyA, sortKeyB) =>
            sortKeyA.localeCompare(sortKeyB)
          )[0] ?? ''

      const shouldIncludeWorkOrder =
        !isCompleteAndClosed &&
        (visibleMilestones.length > 0 ||
          (!isClosed && dayMilestones.length === 0) ||
          (isRecentlyUpdated && !isClosed))

      if (!shouldIncludeWorkOrder) {
        return undefined
      }

      return {
        contracts: (workOrder.workOrderContracts ?? []).map((contract) => ({
          burialSiteName: contract.burialSiteName,
          cemeteryName: contract.cemeteryName,
          committalType: contract.committalType,
          contractId: contract.contractId,
          contractNumber: contract.contractNumber,
          deceasedNames: (contract.contractInterments ?? []).map(
            (interment) => interment.deceasedName
          ),
          directionOfArrival: contract.directionOfArrival,
          directionOfArrivalDescription: contract.directionOfArrivalDescription,
          funeralDateString: contract.funeralDateString,
          funeralDirectorName: contract.funeralDirectorName,
          funeralHomeName: contract.funeralHomeName,
          funeralTimePeriodString: contract.funeralTimePeriodString
        })),
        hasOutstandingMilestones,
        isCompleteAndClosed,
        isRecentlyUpdated,
        serviceDateTimeSortKey,
        workOrderDescription: workOrder.workOrderDescription,
        workOrderId: workOrder.workOrderId,

        workOrderMilestones: visibleMilestones.map((milestone) => ({
          isCompleted: milestone.workOrderMilestoneCompletionDate !== null,
          isOverdue: isMilestoneOverdue(milestone, workdayDateString, now),

          workOrderMilestoneDateString:
            milestone.workOrderMilestoneDateString ?? '',

          workOrderMilestoneDescription:
            milestone.workOrderMilestoneDescription,

          workOrderMilestoneId: milestone.workOrderMilestoneId,

          workOrderMilestoneTimePeriodString:
            milestone.workOrderMilestoneTime === null
              ? ''
              : milestone.workOrderMilestoneTimePeriodString,

          workOrderMilestoneTimeString:
            milestone.workOrderMilestoneTime === null
              ? ''
              : milestone.workOrderMilestoneTimeString,

          workOrderMilestoneType: milestone.workOrderMilestoneType
        })),
        workOrderNumber: workOrder.workOrderNumber,
        workOrderStatus: workOrder.workOrderStatus
      } satisfies TvWorkOrder
    })
    .filter((workOrder) => workOrder !== undefined)
    .toSorted((workOrderA, workOrderB) => {
      const serviceDateTimeA =
        workOrderA.serviceDateTimeSortKey === ''
          ? '9999-12-31 9999'
          : workOrderA.serviceDateTimeSortKey

      const serviceDateTimeB =
        workOrderB.serviceDateTimeSortKey === ''
          ? '9999-12-31 9999'
          : workOrderB.serviceDateTimeSortKey

      if (serviceDateTimeA !== serviceDateTimeB) {
        return serviceDateTimeA.localeCompare(serviceDateTimeB)
      }

      return (workOrderA.workOrderNumber ?? '').localeCompare(
        workOrderB.workOrderNumber ?? ''
      )
    })
}

async function getWorkOrdersForDate(
  workdayDateString: DateString,
  cemeteryId?: string
): Promise<WorkOrder[]> {
  const result = await getWorkOrders(
    {
      cemeteryId,
      workOrderMilestoneDateString: workdayDateString
    },
    {
      includeBurialSites: true,
      includeMilestones: true,
      limit: -1,
      offset: 0
    }
  )

  return result.workOrders
}

async function getIncompletePastMilestonesCount(
  todayDateString: DateString,
  cemeteryId?: string
): Promise<number> {
  const result = await getWorkOrders(
    {
      cemeteryId,
      workOrderOpenStatus: 'open'
    },
    {
      includeMilestones: true,
      limit: -1,
      offset: 0
    }
  )

  return countIncompletePastMilestones(result.workOrders, todayDateString)
}

export type BuildWorkdayTvDataOptions = {
  cemeteryId?: string
  getIncompletePastMilestonesCount?: (
    todayDateString: DateString,
    cemeteryId?: string
  ) => Promise<number>
  getWorkOrdersByDate?: (
    workdayDateString: DateString,
    cemeteryId?: string
  ) => Promise<WorkOrder[]>
  now?: Date
}

export async function buildWorkdayTvData(
  options: BuildWorkdayTvDataOptions = {}
): Promise<WorkdayTvDataResponse> {
  const now = options.now ?? new Date()
  const getWorkOrdersByDate =
    options.getWorkOrdersByDate ?? getWorkOrdersForDate

  const getPastMilestonesCount =
    options.getIncompletePastMilestonesCount ?? getIncompletePastMilestonesCount

  const today = new Date(now)
  today.setHours(0, 0, 0, 0)

  const todayDateString = dateToString(today)
  const incompletePastMilestonesCount = await getPastMilestonesCount(
    todayDateString,
    options.cemeteryId
  )

  let fallbackResponse: WorkdayTvDataResponse | undefined

  for (let dayOffset = 0; dayOffset <= maxFutureDaysToCheck; dayOffset += 1) {
    const workdayDate = new Date(today)
    workdayDate.setDate(workdayDate.getDate() + dayOffset)

    const workdayDateString = dateToString(workdayDate)

    // eslint-disable-next-line no-await-in-loop
    const workOrders = await getWorkOrdersByDate(
      workdayDateString,
      options.cemeteryId
    )

    const tvWorkOrders = toTvWorkOrders(workOrders, workdayDateString, now)

    // eslint-disable-next-line unicorn/consistent-boolean-name
    const remainingActivities = hasRemainingActivities(
      workOrders,
      workdayDateString
    )

    const responseData: WorkdayTvDataResponse = {
      generatedAtMillis: now.getTime(),
      hasTodayWorkdayDate: workdayDateString === todayDateString,
      incompletePastMilestonesCount,
      relevantMilestoneTimeLengthMillis: millisecondsInOneHour,
      workdayDateLabel: getWorkdayDateLabel(workdayDateString, todayDateString),
      workdayDateString,
      workOrders: tvWorkOrders
    }

    if (dayOffset === 0 && !remainingActivities) {
      fallbackResponse = responseData
      continue
    }

    if (tvWorkOrders.length > 0) {
      return responseData
    }
  }

  return (
    fallbackResponse ?? {
      generatedAtMillis: now.getTime(),
      hasTodayWorkdayDate: true,
      incompletePastMilestonesCount,
      relevantMilestoneTimeLengthMillis: millisecondsInOneHour,
      workdayDateLabel: 'Today',
      workdayDateString: todayDateString,
      workOrders: []
    }
  )
}

export default async function handler(
  request: Request<unknown, unknown, unknown, { cemeteryId?: string }>,
  response: Response<WorkdayTvDataResponse>
): Promise<void> {
  const responseData = await buildWorkdayTvData({
    cemeteryId: request.query.cemeteryId
  })

  response.setHeader('Cache-Control', 'no-store')
  response.json(responseData)
}
