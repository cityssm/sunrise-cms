/* eslint-disable max-lines */
import path from 'node:path'
import { debuglog } from 'node:util'

import {
  abuseCheck,
  clearAbuse,
  shutdown as shutdownAbuseCheck
} from '@cityssm/express-abuse-points'
import {
  millisecondsInOneHour,
  millisecondsInOneMinute,
  minutesToMillis
} from '@cityssm/to-millis'
import * as dateTimeFunctions from '@cityssm/utils-datetime'
import compression from 'compression'
import cookieParser from 'cookie-parser'
import { doubleCsrf } from 'csrf-csrf'
import exitHook from 'exit-hook'
import express from 'express'
import rateLimit from 'express-rate-limit'
import session from 'express-session'
import createError, { type HttpError } from 'http-errors'
import * as i18nextMiddleware from 'i18next-http-middleware'
import sessionFileStore from 'session-file-store'

import { DEBUG_NAMESPACE } from '../debug.config.js'
import * as permissionHandlers from '../handlers/permissions.js'
import { getSafeRedirectUrl } from '../helpers/authentication.helpers.js'
import { getCachedBurialSiteStatuses } from '../helpers/cache/burialSiteStatuses.cache.js'
import { getCachedBurialSiteTypes } from '../helpers/cache/burialSiteTypes.cache.js'
import { getCachedCommittalTypes } from '../helpers/cache/committalTypes.cache.js'
import { getCachedContractTypes } from '../helpers/cache/contractTypes.cache.js'
import { getCachedIntermentContainerTypes } from '../helpers/cache/intermentContainerTypes.cache.js'
import { getCachedIntermentDepths } from '../helpers/cache/intermentDepths.cache.js'
import { getCachedServiceTypes } from '../helpers/cache/serviceTypes.cache.js'
import { getCachedSettingValue } from '../helpers/cache/settings.cache.js'
import { getCachedWorkOrderMilestoneTypes } from '../helpers/cache/workOrderMilestoneTypes.cache.js'
import { getCachedWorkOrderTypes } from '../helpers/cache/workOrderTypes.cache.js'
import * as configFunctions from '../helpers/config.helpers.js'
import { useTestDatabases } from '../helpers/database.helpers.js'
import dataLists from '../helpers/dataLists.js'
import { i18next } from '../helpers/i18n.helpers.js'
import * as printFunctions from '../helpers/print.helpers.js'
import { getSessionSecret } from '../helpers/session.helpers.js'
import { getCsrfSecret } from '../helpers/settings.helpers.js'
import packageJson from '../package.json' with { type: 'json' }
import routerAdmin from '../routes/admin.js'
import routerApi from '../routes/api.js'
import routerBurialSites from '../routes/burialSites.js'
import routerCemeteries from '../routes/cemeteries.js'
import routerContracts from '../routes/contracts.js'
import routerDashboard from '../routes/dashboard.js'
import routerFuneralHomes from '../routes/funeralHomes.js'
import routerLogin from '../routes/login.js'
import routerPrint from '../routes/print.js'
import routerReports from '../routes/reports.js'
import routerWorkOrders from '../routes/workOrders.js'

export const { version } = packageJson

const debug = debuglog(`${DEBUG_NAMESPACE}:app`)

const sessionCookieName =
  configFunctions.getConfigProperty('session.cookieName')

function hasSession(request: express.Request): boolean {
  return (
    Object.hasOwn(request.session, 'user') &&
    Object.hasOwn(request.cookies, sessionCookieName)
  )
}

export function shutdownApp(): void {
  shutdownAbuseCheck()
}

/*
 * INITIALIZE APP
 */

export default async function getApp(): Promise<express.Express> {
  const app = express()

  app.use((request, _response, next) => {
    debug(`${request.method} ${request.url}`)
    next()
  })

  /*
   * Configure Views
   */

  app.set('views', 'views').set('view engine', 'ejs')

  /*
   * Adjust headers
   */

  app.disable('x-powered-by')

  app.set(
    'etag',
    !configFunctions.getConfigProperty('reverseProxy.disableEtag')
  )

  if (!configFunctions.getConfigProperty('reverseProxy.disableCompression')) {
    app.use(compression())
  }

  app.set(
    'trust proxy',
    configFunctions.getConfigProperty('reverseProxy.trustProxy')
  )

  /*
   * Parsers
   */

  const parseLimit = '100kb'

  app.use(express.json({ limit: parseLimit }))

  app.use(
    express.urlencoded({
      extended: false,
      limit: parseLimit
    })
  )

  app.use(cookieParser())

  /*
   * Initialize i18n Middleware
   */

  app.use(i18nextMiddleware.handle(i18next))

  /*
   * URL Prefix
   */

  const urlPrefix = configFunctions.getConfigProperty('reverseProxy.urlPrefix')

  if (urlPrefix !== '') {
    debug(`urlPrefix = ${urlPrefix}`)

    app.all('', (_request, response) => {
      response.redirect(urlPrefix)
    })
  }

  /*
   * Rate Limiter
   */

  if (!configFunctions.getConfigProperty('reverseProxy.disableRateLimit')) {
    app.use(
      rateLimit({
        // eslint-disable-next-line @typescript-eslint/no-magic-numbers
        limit: useTestDatabases ? 1_000_000 : 2000,
        windowMs: millisecondsInOneMinute
      })
    )
  }

  /*
   * Static content
   */

  app
    .use(urlPrefix, express.static('public'))
    .use(`${urlPrefix}/locales`, express.static('locales'))
    .use(
      `${urlPrefix}/lib/animateCss`,
      express.static('node_modules/animate.css')
    )
    .use(`${urlPrefix}/lib/bulma`, express.static('node_modules/bulma/css'))
    .use(
      `${urlPrefix}/lib/cityssm-bulma-js/bulma-js.js`,
      express.static('node_modules/@cityssm/bulma-js/dist/bulma-js.js')
    )
    .use(
      `${urlPrefix}/lib/cityssm-fa-glow/fa-glow.min.css`,
      express.static('node_modules/@cityssm/fa-glow/fa-glow.min.css')
    )
    .use(
      `${urlPrefix}/lib/cityssm-bulma-sticky-table/bulma-with-sticky-table.css`,
      express.static(
        'node_modules/@cityssm/bulma-sticky-table/bulma-with-sticky-table.css'
      )
    )
    .use(
      `${urlPrefix}/lib/cityssm-bulma-webapp-js/cityssm.js`,
      express.static('node_modules/@cityssm/bulma-webapp-js/dist/cityssm.js')
    )
    .use(
      `${urlPrefix}/lib/fa`,
      express.static('node_modules/@fortawesome/fontawesome-free')
    )
    .use(
      `${urlPrefix}/lib/i18next/i18next.min.js`,
      express.static('node_modules/i18next/dist/umd/i18next.min.js')
    )
    .use(
      `${urlPrefix}/lib/i18next-http-backend/i18nextHttpBackend.min.js`,
      express.static(
        'node_modules/i18next-http-backend/i18nextHttpBackend.min.js'
      )
    )
    .use(
      `${urlPrefix}/lib/leaflet`,
      express.static('node_modules/leaflet/dist')
    )

  /*
   * SESSION MANAGEMENT
   */

  // eslint-disable-next-line @typescript-eslint/naming-convention
  const FileStoreSession = sessionFileStore(session)

  // Initialize sessions directory
  const sessionsDirectory = path.join('data', 'sessions')

  const sessionDebug = debuglog(`${DEBUG_NAMESPACE}:session`)

  app.use(
    session({
      name: sessionCookieName,

      cookie: {
        maxAge: configFunctions.getConfigProperty('session.maxAgeMillis'),
        sameSite: 'strict',
        secure: configFunctions.getConfigProperty('session.secure')
      },

      secret: getSessionSecret(),

      store: new FileStoreSession({
        logFn: sessionDebug,

        fileExtension: '.json',
        path: sessionsDirectory,

        reapAsync: true,
        reapSyncFallback: true,

        retries: 20
      }),

      resave: true,
      rolling: true,
      saveUninitialized: false
    })
  )

  // Redirect logged in users
  const sessionCheckHandler = (
    request: express.Request,
    response: express.Response,
    next: express.NextFunction
  ): void => {
    if (hasSession(request)) {
      next()
      return
    }

    response.clearCookie(sessionCookieName)

    const redirectUrl = getSafeRedirectUrl(request.originalUrl)

    response.redirect(
      `${urlPrefix}/login?redirect=${encodeURIComponent(redirectUrl)}`
    )
  }

  /*
   * Public Internal
   */

  const customizationsPath = configFunctions.getConfigProperty(
    'settings.customizationsPath'
  )

  // eslint-disable-next-line sonarjs/no-session-cookies-on-static-assets -- Static content that should only be available to logged in users. The session cookie is used to determine if the user is logged in.
  app.use(
    `${urlPrefix}/public-internal`,
    (request, response, next) => {
      if (hasSession(request)) {
        next()
        return
      }

      response.sendStatus(403)
    },
    express.static(path.join(customizationsPath, 'public-internal'))
  )

  /*
   * Locals
   */

  app.use((request, response, next) => {
    response.locals.buildNumber = version

    response.locals.user = request.session.user

    response.locals.configFunctions = configFunctions
    response.locals.printFunctions = printFunctions
    response.locals.dateTimeFunctions = dateTimeFunctions

    response.locals.settingFunctions = {
      getSettingValue: getCachedSettingValue
    }

    response.locals.dataLists = dataLists

    response.locals.urlPrefix = urlPrefix

    const workOrderTypesCount = getCachedWorkOrderTypes().length

    const workOrderMilestoneTypesCount =
      getCachedWorkOrderMilestoneTypes().length

    const committalTypesCount = getCachedCommittalTypes().length

    const serviceTypesCount = getCachedServiceTypes().length

    const intermentContainerTypesCount =
      getCachedIntermentContainerTypes().length

    const intermentDepthsCount = getCachedIntermentDepths().length

    const burialSiteStatusesCount = getCachedBurialSiteStatuses().length

    response.locals.configCounts = {
      burialSiteTypes: getCachedBurialSiteTypes().length,
      contractTypes: getCachedContractTypes().length,

      burialSiteStatuses: burialSiteStatusesCount,
      committalTypes: committalTypesCount,
      intermentContainerTypes: intermentContainerTypesCount,
      intermentDepths: intermentDepthsCount,
      serviceTypes: serviceTypesCount,
      workOrderMilestoneTypes: workOrderMilestoneTypesCount,
      workOrderTypes: workOrderTypesCount,

      configTables: Math.min(
        workOrderTypesCount,
        workOrderMilestoneTypesCount,
        committalTypesCount,
        serviceTypesCount,
        intermentContainerTypesCount,
        intermentDepthsCount,
        burialSiteStatusesCount
      )
    }

    // Initialize i18n translation
    response.locals.t = request.t
    response.locals.i18n = request.i18n
    response.locals.lng = request.language

    next()
  })

  /*
   * LOGIN / LOGOUT
   * Before CSRF Protection
   */

  const loginAbuseCheck = abuseCheck({
    // eslint-disable-next-line @typescript-eslint/naming-convention
    byIP: !configFunctions.getConfigProperty('reverseProxy.trafficIsForwarded'),

    // eslint-disable-next-line @typescript-eslint/naming-convention
    byXForwardedFor: configFunctions.getConfigProperty(
      'reverseProxy.trafficIsForwarded'
    ),

    abusePoints: 1,
    abusePointsMax: 5,

    clearIntervalMillis: millisecondsInOneHour,

    // eslint-disable-next-line @typescript-eslint/no-magic-numbers
    expiryMillis: minutesToMillis(5),

    abuseMessageText: 'Too many login attempts. Please try again later.'
  })

  app.use(`${urlPrefix}/login`, loginAbuseCheck, routerLogin())

  app.get(`${urlPrefix}/logout`, (request, response) => {
    if (hasSession(request)) {
      request.session.destroy(() => {
        clearAbuse(request as unknown as Express.Request)
        response.clearCookie(sessionCookieName)
        response.redirect(`${urlPrefix}/`)
      })
    } else {
      response.redirect(`${urlPrefix}/login`)
    }
  })

  /*
   * CSRF PROTECTION
   */

  if (!configFunctions.getConfigProperty('reverseProxy.disableCsrf')) {
    const {
      doubleCsrfProtection, // This is the default CSRF protection middleware.
      generateCsrfToken // Use this in your routes to provide a CSRF token.
    } = doubleCsrf({
      getSecret: (_request) => getCsrfSecret(), // Return a secret for the request
      getSessionIdentifier: (request) => request.session.id, // Return the request's unique identifier

      skipCsrfProtection(request) {
        return request.path.startsWith(`${urlPrefix}/api/`)
      }
    })

    app.use(doubleCsrfProtection)

    app.use((request, response, next) => {
      response.locals.csrfToken = generateCsrfToken(request, response)

      next()
    })
  }

  /*
   * ROUTES
   */

  app.get(`${urlPrefix}/`, sessionCheckHandler, (_request, response) => {
    response.redirect(`${urlPrefix}/dashboard`)
  })

  app
    .use(`${urlPrefix}/dashboard`, sessionCheckHandler, routerDashboard())
    .use(`${urlPrefix}/print`, sessionCheckHandler, routerPrint())
    .use(`${urlPrefix}/cemeteries`, sessionCheckHandler, routerCemeteries())
    .use(`${urlPrefix}/burial-sites`, sessionCheckHandler, routerBurialSites())
    .use(
      `${urlPrefix}/funeral-homes`,
      sessionCheckHandler,
      routerFuneralHomes()
    )
    .use(`${urlPrefix}/contracts`, sessionCheckHandler, await routerContracts())
    .use(`${urlPrefix}/work-orders`, sessionCheckHandler, routerWorkOrders())
    .use(`${urlPrefix}/reports`, sessionCheckHandler, routerReports())

  app.use(
    `${urlPrefix}/api/:apiKey`,
    permissionHandlers.apiGetHandler,
    routerApi()
  )

  app.use(
    `${urlPrefix}/admin`,
    sessionCheckHandler,
    permissionHandlers.adminGetHandler,
    routerAdmin()
  )

  if (configFunctions.getConfigProperty('session.doKeepAlive')) {
    app.all(`${urlPrefix}/keepAlive`, (request, response) => {
      response.json({
        activeSession: request.session.user !== undefined
      })
    })
  }

  /*
   * Error handling
   */

  // Catch 404 and forward to error handler
  app.use(
    (
      _request: express.Request,
      _response: express.Response,
      next: express.NextFunction
    ) => {
      next(createError(404))
    }
  )

  // Error handler
  app.use(
    (
      error: Partial<HttpError>,
      request: express.Request,
      response: express.Response,
      _next: express.NextFunction
    ) => {
      // Set locals, only providing error in development
      response.locals.message = error.message
      response.locals.error =
        request.app.get('env') === 'development' ? error : {}

      response.locals.configFunctions = configFunctions
      response.locals.urlPrefix = configFunctions.getConfigProperty(
        'reverseProxy.urlPrefix'
      )

      // Initialize i18n translation
      response.locals.t = request.t
      response.locals.i18n = request.i18n
      response.locals.lng = request.language

      // Render the error page
      response.status(error.status ?? 500)
      response.render('error')
    }
  )

  exitHook(() => {
    shutdownApp()
  })

  return app
}
