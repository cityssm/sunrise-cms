import type {
  ActiveDirectoryAuthenticatorConfiguration,
  ADWebAuthAuthenticatorConfiguration,
  FunctionAuthenticatorConfiguration,
  PlainTextAuthenticatorConfiguration
} from '@cityssm/authentication-helper'
import type { DynamicsGP } from '@cityssm/dynamics-gp'
import type { MsGraphMailApiConfig } from '@cityssm/ms-graph-mail'
import { hoursToMillis } from '@cityssm/to-millis'

import type { NtfyTopic } from '../integrations/ntfy/types.js'
import type {
  ConfigBurialSiteNameSegments,
  DynamicsGpLookup
} from '../types/config.types.js'

export const configDefaultValues = {
  'application.applicationName': 'Sunrise CMS',
  'application.appUrl': undefined as string | undefined,
  'application.backgroundUrl': '/images/cemetery-background.jpg',
  'application.httpPort': 9000,
  'application.logoUrl': '/images/sunrise-cms.svg',
  'application.maximumProcesses': 4,
  'application.useTestDatabases': false,

  'application.attachmentsPath': 'data/attachments',
  'application.maxAttachmentFileSize': 20,

  'login.authentication': undefined as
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
    | undefined,
  'login.domain': '',

  'reverseProxy.disableCompression': false,
  'reverseProxy.disableCsrf': false,
  'reverseProxy.disableEtag': false,
  'reverseProxy.disableRateLimit': false,
  'reverseProxy.trafficIsForwarded': false,
  'reverseProxy.trustProxy': false,
  'reverseProxy.urlPrefix': '',

  'session.cookieName': 'sunrise-user-sid',
  'session.doKeepAlive': false,
  'session.maxAgeMillis': hoursToMillis(1),
  'session.secure': false,

  'users.canLogin': ['administrator'],

  'users.canUpdate': [] as string[],
  'users.canUpdateCemeteries': [] as string[],
  'users.canUpdateContracts': [] as string[],
  'users.canUpdateWorkOrders': [] as string[],

  'users.isAdmin': ['administrator'],
  'users.testing': [] as string[],

  'settings.customizationsPath': '.',

  'settings.latitudeMax': 90,
  'settings.latitudeMin': -90,
  'settings.longitudeMax': 180,
  'settings.longitudeMin': -180,

  'settings.addressLabels': 'ca' as 'ca' | 'us',

  'settings.cemeteries.refreshImageChanges': false,

  'settings.burialSites.burialSiteNameSegments': {
    includeCemeteryKey: false,
    separator: '-',

    segments: {
      1: {
        isAvailable: true,
        isRequired: true,
        label: 'Plot Number',
        maxLength: 20,
        minLength: 1
      }
    }
  } as unknown as ConfigBurialSiteNameSegments,

  'settings.burialSites.burialSiteNameSegments.includeCemeteryKey': false,

  'settings.burialSites.refreshImageChanges': false,

  'settings.contracts.burialSiteIdIsRequired': true,

  'settings.contracts.contractNumberLength': 10,

  'settings.contracts.contractEndDateIsAvailable': true,
  'settings.contracts.contractEndDateIsRequired': false,

  'settings.contracts.prints': ['screen/contract'],

  'settings.fees.taxPercentageDefault': 0,

  'settings.workOrders.workOrderNumberLength': 6,

  'settings.workOrders.calendarEmailAddress': 'no-reply@127.0.0.1',
  'settings.workOrders.prints': ['pdf/workOrder', 'pdf/workOrder-commentLog'],

  'settings.adminCleanup.recordDeleteAgeDays': 60,

  'settings.printPdf.browser': 'chrome' as 'chrome' | 'firefox',
  'settings.printPdf.contentDisposition': 'attachment' as
    'attachment' | 'inline',

  'settings.auditLog.enabled': false,

  'settings.databaseBackup.taskIsEnabled': false,

  'settings.databaseBackup.backupHour': 2,
  'settings.databaseBackup.deleteAgeDays': 0,

  // Portal

  'integrations.portal.integrationIsEnabled': false,

  'integrations.portal.apiKey': '',
  'integrations.portal.apiUrl': '',

  // Dynamics GP

  'integrations.dynamicsGp.integrationIsEnabled': false,
  'integrations.dynamicsGp.mssqlConfig':
    undefined as unknown as ConstructorParameters<typeof DynamicsGP>[0],

  'integrations.dynamicsGp.lookupOrder': ['invoice'] as DynamicsGpLookup[],

  'integrations.dynamicsGp.accountCodes': [] as string[],
  'integrations.dynamicsGp.itemNumbers': [] as string[],
  'integrations.dynamicsGp.trialBalanceCodes': [] as string[],

  // MS Graph Calendar

  'integrations.msGraphCalendar.integrationIsEnabled': false,

  'integrations.msGraphCalendar.apiConfig': undefined as
    MsGraphMailApiConfig | undefined,
  'integrations.msGraphCalendar.calendarId': undefined as string | undefined,

  // Consigno Cloud

  'integrations.consignoCloud.integrationIsEnabled': false,

  'integrations.consignoCloud.apiKey': '',
  'integrations.consignoCloud.apiSecret': '',
  'integrations.consignoCloud.baseUrl': '',

  // Ntfy

  'integrations.ntfy.integrationIsEnabled': false,
  'integrations.ntfy.server': '',
  'integrations.ntfy.topics': {} as unknown as Partial<
    Record<NtfyTopic, string>
  >
}

export default configDefaultValues
