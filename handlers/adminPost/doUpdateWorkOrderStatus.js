import updateWorkOrderStatus from '../../database/updateWorkOrderStatus.js';
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js';
import { sanitizeWorkOrderStatusColor, sanitizeWorkOrderStatusIconClass } from '../../helpers/sanitizers.helpers.js';
export default function handler(request, response) {
    const success = updateWorkOrderStatus(request.body.workOrderStatusId, request.body.workOrderStatus, sanitizeWorkOrderStatusIconClass(request.body.workOrderStatusIconClass), sanitizeWorkOrderStatusColor(request.body.workOrderStatusColor), request.session.user);
    const workOrderStatuses = getCachedWorkOrderStatuses();
    response.json({
        success,
        workOrderStatuses
    });
}
