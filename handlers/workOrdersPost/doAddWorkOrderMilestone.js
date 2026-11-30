import { debuglog } from 'node:util';
import addWorkOrderMilestone from '../../database/addWorkOrderMilestone.js';
import getWorkOrderMilestones from '../../database/getWorkOrderMilestones.js';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { getDatabaseConnection } from '../../helpers/database.helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:handlers:workOrders:doAddWorkOrderMilestone`);
export default async function handler(request, response) {
    let database;
    try {
        database = getDatabaseConnection();
        const workOrderMilestoneId = addWorkOrderMilestone(request.body, request.session.user, database);
        const workOrderMilestones = getWorkOrderMilestones({
            workOrderId: request.body.workOrderId
        }, {
            orderBy: 'completion'
        }, database);
        response.json({
            success: true,
            workOrderMilestoneId,
            workOrderMilestones
        });
    }
    catch (error) {
        debug(JSON.stringify(error, undefined, 2));
        response
            .status(500)
            .json({ errorMessage: 'Database error', success: false });
    }
    finally {
        database?.close();
    }
}
