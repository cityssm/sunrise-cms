import type { DatabaseSync, SQLOutputValue } from 'node:sqlite'

import { dateIntegerToString } from '@cityssm/utils-datetime'

import { getDatabaseConnection } from '../helpers/database.helpers.js'
import type { WorkOrder } from '../types/record.types.js'

import getBurialSites from './getBurialSites.js'
import getContracts from './getContracts.js'
import getWorkOrderComments from './getWorkOrderComments.js'
import getWorkOrderMilestones from './getWorkOrderMilestones.js'

type WorkOrderOptions = {
  includeBurialSites: boolean
  includeComments: boolean
  includeMilestones: boolean
}

const baseSql = /* sql */ `
  SELECT
    w.workOrderId,
    w.workOrderTypeId,
    t.workOrderType,
    w.workOrderNumber,
    w.workOrderDescription,
    w.workOrderOpenDate,
    userFn_dateIntegerToString (w.workOrderOpenDate) AS workOrderOpenDateString,
    w.workOrderCloseDate,
    userFn_dateIntegerToString (w.workOrderCloseDate) AS workOrderCloseDateString,
    w.workOrderStatusId,
    s.workOrderStatus,
    s.workOrderStatusIconClass,
    s.workOrderStatusColor,
    w.recordCreate_username,
    w.recordCreate_timeMillis,
    w.recordUpdate_username,
    w.recordUpdate_timeMillis
  FROM
    WorkOrders w
    LEFT JOIN WorkOrderTypes t ON w.workOrderTypeId = t.workOrderTypeId
    LEFT JOIN WorkOrderStatuses s ON w.workOrderStatusId = s.workOrderStatusId
  WHERE
    w.recordDelete_timeMillis IS NULL
`

export default async function getWorkOrder(
  workOrderId: number | string,
  options: WorkOrderOptions,
  connectedDatabase?: DatabaseSync
): Promise<WorkOrder | undefined> {
  return _getWorkOrder(
    `${baseSql} AND w.workOrderId = ?`,
    workOrderId,
    options,
    connectedDatabase
  )
}

export async function getWorkOrderByWorkOrderNumber(
  workOrderNumber: string,
  connectedDatabase?: DatabaseSync
): Promise<WorkOrder | undefined> {
  return _getWorkOrder(
    `${baseSql} AND w.workOrderNumber = ?`,
    workOrderNumber,
    {
      includeBurialSites: true,
      includeComments: true,
      includeMilestones: true
    },
    connectedDatabase
  )
}

async function _getWorkOrder(
  sql: string,
  workOrderIdOrWorkOrderNumber: number | string,
  options: WorkOrderOptions,
  connectedDatabase?: DatabaseSync
): Promise<WorkOrder | undefined> {
  const database = connectedDatabase ?? getDatabaseConnection()

  database.function(
    'userFn_dateIntegerToString',
    {
      deterministic: true
    },
    (dateInteger: SQLOutputValue) => dateIntegerToString(dateInteger as number)
  )

  const workOrder = database.prepare(sql).get(workOrderIdOrWorkOrderNumber) as
    WorkOrder | undefined

  if (workOrder !== undefined) {
    if (options.includeBurialSites) {
      const burialSiteResults = getBurialSites(
        {
          workOrderId: workOrder.workOrderId
        },
        {
          includeContractCount: false,
          shouldIncludeDeletedRecords: true,
          limit: -1,
          offset: 0
        },
        database
      )

      workOrder.workOrderBurialSites = burialSiteResults.burialSites

      const workOrderContractsResults = await getContracts(
        {
          workOrderId: workOrder.workOrderId
        },
        {
          includeFees: false,
          includeInterments: true,
          includeTransactions: false,
          limit: -1,
          offset: 0
        },
        database
      )

      workOrder.workOrderContracts = workOrderContractsResults.contracts
    }

    if (options.includeComments) {
      workOrder.workOrderComments = getWorkOrderComments(
        workOrder.workOrderId,
        database
      )
    }

    if (options.includeMilestones) {
      workOrder.workOrderMilestones = getWorkOrderMilestones(
        {
          workOrderId: workOrder.workOrderId
        },
        {
          includeWorkOrders: false,
          orderBy: 'completion'
        },
        database
      )
    }
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  return workOrder
}
