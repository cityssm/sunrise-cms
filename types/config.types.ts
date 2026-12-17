import type {
  ActiveDirectoryAuthenticatorConfiguration,
  ADWebAuthAuthenticatorConfiguration,
  FunctionAuthenticatorConfiguration,
  PlainTextAuthenticatorConfiguration
} from '@cityssm/authentication-helper'
import type { ConsignoCloudAPIConfig } from '@cityssm/consigno-cloud-api'
import type { DynamicsGP } from '@cityssm/dynamics-gp'
import type { MsGraphMailApiConfig } from '@cityssm/ms-graph-mail'

import type { NtfyTopic } from '../integrations/ntfy/types.js'

export type Config = {
  application: ConfigApp

  session: ConfigSession

  /**
   * Reverse Proxy Configuration
   */
  reverseProxy: {
    /**
     * Disable Compression
     */
    disableCompression?: boolean

    /**
     * Disable ETag
     */
    disableEtag?: boolean

    /**
     * Disable Rate Limiting
     */
    disableRateLimit?: boolean

    /**
     * Disable CSRF Protection
     */
    disableCsrf?: boolean

    /**
     * Is traffic forwarded by a reverse proxy
     */
    trafficIsForwarded?: boolean

    /**
     * Trust Proxy
     */
    trustProxy?: boolean

    /**
     * URL Prefix, should start with a slash, but have no trailing slash
     */
    urlPrefix?: string
  }

  login?: {
    authentication:
      | {
          config: ActiveDirectoryAuthenticatorConfiguration
          type: 'activeDirectory'
        }
      | {
          config: ADWebAuthAuthenticatorConfiguration
          type: 'adWebAuth'
        }
      | {
          config: FunctionAuthenticatorConfiguration
          type: 'function'
        }
      | {
          config: PlainTextAuthenticatorConfiguration
          type: 'plainText'
        }
    domain: string
  }

  /**
   * Users - Can also be defined in the database
   */
  users: {
    testing?: Array<`*${string}`>

    canLogin?: string[]

    canUpdate?: string[]

    canUpdateCemeteries?: string[]
    canUpdateContracts?: string[]
    canUpdateTransactions?: string[]
    canUpdateWorkOrders?: string[]

    isAdmin?: string[]
  }

  settings: {
    /**
     * The maximum latitude
     */
    latitudeMax?: number

    /**
     * The minimum latitude
     */
    latitudeMin?: number

    /**
     * The maximum longitude
     */
    longitudeMax?: number

    /**
     * The minimum longitude
     */
    longitudeMin?: number

    customizationsPath?: string

    fees: {
      taxPercentageDefault?: number
    }

    cemeteries: {
      /**
       * Whether to watch the cemetery image folder for changes, and automatically refresh the image list.
       */
      refreshImageChanges?: boolean
    }

    burialSites: {
      burialSiteNameSegments?: ConfigBurialSiteNameSegments
      /**
       * Whether to watch the burial site image folder for changes, and automatically refresh the image list.
       */
      refreshImageChanges?: boolean
    }

    contracts: {
      /**
       * Whether a burial site is required to create a contract
       */
      burialSiteIdIsRequired?: boolean
      /**
       * Whether the contract end date is available
       */
      contractEndDateIsAvailable?: boolean
      /**
       * Whether the contract end date is required
       */
      contractEndDateIsRequired?: boolean
      prints?: string[]
    }

    workOrders: {
      calendarEmailAddress?: string
      prints?: string[]
      workOrderNumberLength?: number
    }

    adminCleanup: {
      recordDeleteAgeDays?: number
    }

    printPdf: {
      browser?: 'chrome' | 'firefox'
      contentDisposition?: 'attachment' | 'inline'
    }

    databaseBackup: {
      taskIsEnabled: boolean

      backupHour?: number
      deleteAgeDays?: number
    }

    auditLog: {
      enabled?: boolean
    }
  }

  integrations: {
    portal?: {
      integrationIsEnabled: boolean

      /**
       * The base URL of the portal API, including the protocol, host, and port.
       */
      apiUrl?: string

      apiKey?: string
    }

    msGraphCalendar?: {
      integrationIsEnabled: boolean

      apiConfig?: MsGraphMailApiConfig

      calendarId?: string
    }

    dynamicsGp?: {
      integrationIsEnabled: boolean
      mssqlConfig?: ConstructorParameters<typeof DynamicsGP>[0]

      accountCodes?: string[]
      itemNumbers?: string[]
      lookupOrder?: DynamicsGpLookup[]
      trialBalanceCodes?: string[]
    }

    consignoCloud?: Partial<ConsignoCloudAPIConfig> & {
      integrationIsEnabled: boolean
    }

    ntfy?: {
      integrationIsEnabled: boolean
      server?: string
      topics?: Partial<Record<NtfyTopic, string>>
    }
  }
}

export type DynamicsGpLookup =
  'diamond/cashReceipt' | 'diamond/extendedInvoice' | 'invoice'

type ConfigApp = {
  applicationName?: string
  httpPort?: number

  /**
   * The base, public facing URL of the application, including the protocol (http or https), and any URL prefixes
   */
  appUrl?: string

  backgroundUrl?: string
  logoUrl?: string

  /**
   * The maximum number of concurrent processes
   */
  maximumProcesses?: number

  /**
   * Use test databases
   */
  useTestDatabases?: boolean

  attachmentsPath?: string

  /**
   * In megabytes
   */
  maxAttachmentFileSize?: number
}

type ConfigSession = {
  cookieName?: string
  maxAgeMillis?: number
  secret?: string
  secure?: boolean

  doKeepAlive?: boolean
}

export type ConfigBurialSiteNameSegments = {
  includeCemeteryKey?: boolean
  segments: Partial<
    Record<
      '1' | '2' | '3' | '4' | '5',
      {
        isAvailable?: boolean
        isRequired?: boolean
        label?: string
        maxLength?: number
        minLength?: number
        prefix?: string
        suffix?: string
      }
    >
  >
  separator?: string
}
