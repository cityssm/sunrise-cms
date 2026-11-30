import { getWorkOrderByWorkOrderNumber } from '../../database/getWorkOrder.js';
import { getConfigProperty } from '../../helpers/config.helpers.js';
export default async function handler(request, response) {
    const workOrder = await getWorkOrderByWorkOrderNumber(request.params.workOrderNumber);
    if (workOrder === undefined) {
        response.redirect(`${getConfigProperty('reverseProxy.urlPrefix')}/work-orders/?error=workOrderNumberNotFound`);
        return;
    }
    response.redirect(`${getConfigProperty('reverseProxy.urlPrefix')}/work-orders/${workOrder.workOrderId.toString()}`);
}
