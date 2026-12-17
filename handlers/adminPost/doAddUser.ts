import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import type { Request, Response } from 'express'

import addUser from '../../database/addUser.js'
import getUsers from '../../database/getUsers.js'
import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { getDatabaseConnection } from '../../helpers/database.helpers.js'
import type { DatabaseUser } from '../../types/record.types.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:handlers:admin:doAddUser`)

export type DoAddUserResponse =
  | { errorMessage: string; success: false }
  | { success: true; users: DatabaseUser[] }

export default function handler(
  request: Request<
    unknown,
    unknown,
    {
      username: string

      canUpdateCemeteries?: string
      canUpdateContracts?: string
      canUpdateTransactions?: string
      canUpdateWorkOrders?: string
      isAdmin?: string
    }
  >,
  response: Response<DoAddUserResponse>
): void {
  const {
    username,

    canUpdateCemeteries = '0',
    canUpdateContracts = '0',
    canUpdateTransactions = '0',
    canUpdateWorkOrders = '0',
    isAdmin = '0'
  } = request.body

  let database: DatabaseSync | undefined

  try {
    database = getDatabaseConnection()

    const success = addUser(
      {
        username,

        canUpdateCemeteries: canUpdateCemeteries === '1',
        canUpdateContracts: canUpdateContracts === '1',
        canUpdateTransactions: canUpdateTransactions === '1',
        canUpdateWorkOrders: canUpdateWorkOrders === '1',
        isAdmin: isAdmin === '1'
      },
      request.session.user as User,
      database
    )

    if (!success) {
      response
        .status(400)
        .json({ errorMessage: 'User name already exists', success: false })
      return
    }

    const users = getUsers(database)

    response.json({
      success,

      users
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
