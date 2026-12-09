import updateWorkOrderStatus from '../../database/updateWorkOrderStatus.js';
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js';
function sanitizeWorkOrderStatusIconClass(workOrderStatusIconClass = '') {
    const iconClass = workOrderStatusIconClass.trim();
    return iconClass === '' ? 'fa-circle' : iconClass;
}
function sanitizeWorkOrderStatusColor(workOrderStatusColor = '') {
    const color = workOrderStatusColor.trim().replace(/^#/, '');
    return /^[0-9a-f]{6}$/i.test(color) ? color : '000000';
}
export default function handler(request, response) {
    const success = updateWorkOrderStatus(request.body.workOrderStatusId, request.body.workOrderStatus, sanitizeWorkOrderStatusIconClass(request.body.workOrderStatusIconClass), sanitizeWorkOrderStatusColor(request.body.workOrderStatusColor), request.session.user);
    const workOrderStatuses = getCachedWorkOrderStatuses();
    response.json({
        success,
        workOrderStatuses
    });
}
