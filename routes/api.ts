import { Router } from 'express'

import handler_milestoneICS from '../handlers/apiGet/milestoneICS.js'
import handler_workdayTv from '../handlers/apiGet/workdayTV.js'
import handler_workdayTvData from '../handlers/apiGet/workdayTvData.js'

export default function getApiRouter(): Router {
  // eslint-disable-next-line new-cap
  const router = Router({
    mergeParams: true
  })

  router.get('/milestoneICS', handler_milestoneICS)
  router.get('/workdayTV', handler_workdayTv)
  router.get('/workdayTVData', handler_workdayTvData)

  return router
}
