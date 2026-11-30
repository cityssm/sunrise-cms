/* eslint-disable express-security/require-route-authentication -- Authentication handled in app */

import { Router } from 'express'

import handler_dashboard from '../handlers/dashboardGet/dashboard.js'
import handler_updateLog from '../handlers/dashboardGet/updateLog.js'
import handler_userSettings from '../handlers/dashboardGet/userSettings.js'
import handler_doGetRecordUpdateLog from '../handlers/dashboardPost/doGetRecordUpdateLog.js'
import handler_doResetApiKey from '../handlers/dashboardPost/doResetApiKey.js'
import handler_doUpdateConsignoCloudUserSettings from '../handlers/dashboardPost/doUpdateConsignoCloudUserSettings.js'

export default function getDashboardRouter(): Router {
  // eslint-disable-next-line new-cap
  const router = Router()

  router.get('/', handler_dashboard)

  // User Settings

  router
    .get('/user-settings', handler_userSettings)
    .post(
      '/doUpdateConsignoCloudUserSettings',
      handler_doUpdateConsignoCloudUserSettings
    )
    .post('/doResetApiKey', handler_doResetApiKey)

  // Update Log

  router
    .get('/update-log', handler_updateLog)
    .post('/doGetRecordUpdateLog', handler_doGetRecordUpdateLog)

  return router
}
