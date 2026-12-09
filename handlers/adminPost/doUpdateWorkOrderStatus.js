import { updateWorkOrderStatus } from '../../database/updateRecord.js';
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js';
function sanitizeWorkOrderStatusIconClass(workOrderStatusIconClass) {
    const iconClass = (workOrderStatusIconClass ?? '').trim();
    return iconClass === '' ? 'fa-circle' : iconClass;
}
function sanitizeWorkOrderStatusColor(workOrderStatusColor) {
    const color = (workOrderStatusColor ?? '').trim().replace(/^#/, '');
    return /^[a-fA-F0-9]{6}$/.test(color) ? color : '000000';
}
export default function handler(request, response) {
    const success = updateWorkOrderStatus(request.body.workOrderStatusId, request.body.workOrderStatus, sanitizeWorkOrderStatusIconClass(request.body.workOrderStatusIconClass), sanitizeWorkOrderStatusColor(request.body.workOrderStatusColor), request.session.user);
    const workOrderStatuses = getCachedWorkOrderStatuses();
    response.json({
        success,
        workOrderStatuses
    });
}
