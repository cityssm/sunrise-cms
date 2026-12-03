import { Router } from 'express'

import handler_milestoneICS from '../handlers/apiGet/milestoneICS.js'
import handler_workdayTV from '../handlers/apiGet/workdayTV.js'
import handler_workdayTVData from '../handlers/apiGet/workdayTVData.js'

export default function getApiRouter(): Router {
  // eslint-disable-next-line new-cap
  const router = Router({
    mergeParams: true
  })

  router.get('/milestoneICS', handler_milestoneICS)
  router.get('/workdayTV', handler_workdayTV)
  router.get('/workdayTVData', handler_workdayTVData)

  return router
}
