import { Router } from 'express'

import handler_milestoneICS from '../handlers/apiGet/milestoneICS.js'
import handler_workdayTv from '../handlers/apiGet/workdayTv.js'
import handler_workdayTvData from '../handlers/apiGet/workdayTvData.js'

export default function getApiRouter(): Router {
  // eslint-disable-next-line new-cap
  const router = Router({
    mergeParams: true
  })

  router.get('/milestoneICS', handler_milestoneICS)

  router
    .get('/workdayTv', handler_workdayTv)
    .post('/workdayTvData', handler_workdayTvData)

  return router
}
