import addWorkOrderStatus from '../../database/addWorkOrderStatus.js';
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js';
import { sanitizeWorkOrderStatusColor, sanitizeWorkOrderStatusIconClass } from '../../helpers/sanitizers.helpers.js';
export default function handler(request, response) {
    const workOrderStatusId = addWorkOrderStatus(request.body.workOrderStatus, request.body.orderNumber ?? -1, sanitizeWorkOrderStatusIconClass(request.body.workOrderStatusIconClass), sanitizeWorkOrderStatusColor(request.body.workOrderStatusColor), request.session.user);
    const workOrderStatuses = getCachedWorkOrderStatuses();
    response.json({
        workOrderStatuses,
        workOrderStatusId
    });
}
