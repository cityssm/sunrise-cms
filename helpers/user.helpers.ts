import getUserFromDatabase from '../database/getUser.js'
import getUserSettings from '../database/getUserSettings.js'

import { getUsernameFromApiKey } from './cache/apiKeys.cache.js'
import { getConfigProperty } from './config.helpers.js'

export type ApiRequest = {
  params?: {
    apiKey?: string
  }
}

export type UserRequest = {
  session?: {
    user?: User
  }
}

export function isApiKeyValid(request: ApiRequest): boolean {
  const apiKey = request.params?.apiKey

  if (apiKey === undefined) {
    return false
  }

  const username = getUsernameFromApiKey(apiKey)?.toLowerCase()

  if (username === undefined) {
    return false
  }

  return getConfigProperty('users.canLogin').some(
    (currentUsername) => username === currentUsername.toLowerCase()
  )
}

export function canUserUpdateCemeteries(request: UserRequest): boolean {
  return request.session?.user?.userProperties.canUpdateCemeteries ?? false
}

export function canUserUpdateContracts(request: UserRequest): boolean {
  return request.session?.user?.userProperties.canUpdateContracts ?? false
}

export function canUserUpdateTransactions(request: UserRequest): boolean {
  return request.session?.user?.userProperties.canUpdateTransactions ?? false
}

export function canUserUpdateWorkOrders(request: UserRequest): boolean {
  return request.session?.user?.userProperties.canUpdateWorkOrders ?? false
}

export function isUserAdmin(request: UserRequest): boolean {
  return request.session?.user?.userProperties.isAdmin ?? false
}

export function getUser(username: string): User | undefined {
  const usernameLowerCase = username.toLowerCase()

  // First check local users in database
  const localUser = getUserFromDatabase(usernameLowerCase)

  if (localUser?.isActive ?? false) {
    const userSettings = getUserSettings(username)

    return {
      username: usernameLowerCase,
      userProperties: {
        canUpdateCemeteries: localUser?.canUpdateCemeteries ?? false,
        canUpdateContracts: localUser?.canUpdateContracts ?? false,
        canUpdateTransactions: localUser?.canUpdateTransactions ?? false,
        canUpdateWorkOrders: localUser?.canUpdateWorkOrders ?? false,
        isAdmin: localUser?.isAdmin ?? false
      },
      userSettings
    } satisfies User
  }

  // Fallback to config-based users
  const canLogin =
    localUser === undefined &&
    getConfigProperty('users.canLogin').some(
      (currentUsername) => usernameLowerCase === currentUsername.toLowerCase()
    )

  if (canLogin) {
    const canUpdateAll = getConfigProperty('users.canUpdate').some(
      (currentUsername) => usernameLowerCase === currentUsername.toLowerCase()
    )

    const canUpdateCemeteries =
      canUpdateAll ||
      getConfigProperty('users.canUpdateCemeteries').some(
        (currentUsername) => usernameLowerCase === currentUsername.toLowerCase()
      )

    const canUpdateContracts =
      canUpdateAll ||
      getConfigProperty('users.canUpdateContracts').some(
        (currentUsername) => usernameLowerCase === currentUsername.toLowerCase()
      )

    const canUpdateWorkOrders =
      canUpdateAll ||
      getConfigProperty('users.canUpdateWorkOrders').some(
        (currentUsername) => usernameLowerCase === currentUsername.toLowerCase()
      )

    const canUpdateTransactions =
      canUpdateAll ||
      getConfigProperty('users.canUpdateTransactions').some(
        (currentUsername) => usernameLowerCase === currentUsername.toLowerCase()
      )

    const isAdmin = getConfigProperty('users.isAdmin').some(
      (currentUsername) => usernameLowerCase === currentUsername.toLowerCase()
    )

    const userSettings = getUserSettings(username)

    return {
      username: usernameLowerCase,
      userProperties: {
        canUpdateCemeteries,
        canUpdateContracts,
        canUpdateTransactions,
        canUpdateWorkOrders,
        isAdmin
      },
      userSettings
    } satisfies User
  }

  return undefined
}
