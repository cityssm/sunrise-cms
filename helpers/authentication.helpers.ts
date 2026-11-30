import { debuglog } from 'node:util'

import {
  type BaseAuthenticator,
  ActiveDirectoryAuthenticator,
  ADWebAuthAuthenticator,
  FunctionAuthenticator,
  PlainTextAuthenticator
} from '@cityssm/authentication-helper'

import { DEBUG_NAMESPACE } from '../debug.config.js'

import { getConfigProperty } from './config.helpers.js'
import { useTestDatabases } from './database.helpers.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:helpers:authentication`)

let authenticator: BaseAuthenticator | undefined

const authenticationConfig = getConfigProperty('login.authentication')

const domain = getConfigProperty('login.domain')

if (authenticationConfig === undefined) {
  debug('`login.authentication` not defined.')
} else {
  switch (authenticationConfig.type) {
    case 'activeDirectory': {
      authenticator = new ActiveDirectoryAuthenticator(
        authenticationConfig.config
      )
      break
    }

    case 'adWebAuth': {
      authenticator = new ADWebAuthAuthenticator(authenticationConfig.config)
      break
    }

    case 'function': {
      authenticator = new FunctionAuthenticator(authenticationConfig.config)
      break
    }

    case 'plainText': {
      debug('WARNING: Using plain text authentication.')
      authenticator = new PlainTextAuthenticator(authenticationConfig.config)
      break
    }

    // eslint-disable-next-line @typescript-eslint/switch-exhaustiveness-check
    default: {
      debug("Unknown 'login.authentication' type")
    }
  }
}

// eslint-disable-next-line unicorn/consistent-boolean-name
export async function authenticate(
  username: string,
  passwordPlain: string
): Promise<boolean> {
  if (username === '' || passwordPlain === '') {
    return false
  }

  let isAuthenticated = false

  if (username.startsWith('*')) {
    // Test user

    if (useTestDatabases && username === passwordPlain) {
      isAuthenticated = getConfigProperty('users.testing').includes(username)

      if (isAuthenticated) {
        debug(`Authenticated testing user: ${username}`)
      }
    }
  } else if (authenticator !== undefined) {
    isAuthenticated = await authenticator.authenticate(
      `${domain}\\${username}`,
      passwordPlain
    )
  }

  return isAuthenticated
}

/* cspell:ignore burialsites burialsitetypes contracttypes milestonecalendar updatelog workorders */

const safeRedirects = new Set([
  '/admin/audit-logs',
  '/admin/burial-site-types',
  '/admin/cleanup',
  '/admin/contract-types',
  '/admin/fees',
  '/admin/settings',
  '/admin/stat-holidays',
  '/admin/tables',
  '/admin/users',
  '/burial-sites',
  '/burial-sites/new',
  '/cemeteries',
  '/cemeteries/new',
  '/contracts',
  '/contracts/new',
  '/dashboard',
  '/dashboard/updatelog',
  '/reports',
  '/work-orders',
  '/work-orders/milestone-calendar',
  '/work-orders/new',
  '/work-orders/outlook',
  '/work-orders/workday'
])

const recordUrl =
  /^\/(?:cemeteries|burial-sites|contracts|funeral-homes|work-orders)\/\d+(?:\/edit)?$/v

const printUrl = /^\/print\/(?:pdf|screen)\/[\d\-/=?A-Za-z]+$/

export function getSafeRedirectUrl(possibleRedirectUrl = ''): string {
  const urlPrefix = getConfigProperty('reverseProxy.urlPrefix')

  if (typeof possibleRedirectUrl === 'string') {
    const urlToCheck = possibleRedirectUrl.startsWith(urlPrefix)
      ? possibleRedirectUrl.slice(urlPrefix.length)
      : possibleRedirectUrl

    const urlToCheckLowerCase = urlToCheck.toLowerCase()

    if (
      safeRedirects.has(urlToCheckLowerCase) ||
      recordUrl.test(urlToCheckLowerCase) ||
      printUrl.test(urlToCheck)
    ) {
      return urlPrefix + urlToCheck
    }
  }

  return `${urlPrefix}/dashboard/`
}
