import { getCachedBurialSiteStatuses } from '../../helpers/cache/burialSiteStatuses.cache.js';
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js';
import { getCachedCommittalTypes } from '../../helpers/cache/committalTypes.cache.js';
import { getCachedIntermentContainerTypes } from '../../helpers/cache/intermentContainerTypes.cache.js';
import { getCachedIntermentDepths } from '../../helpers/cache/intermentDepths.cache.js';
import { getCachedPaymentTypes } from '../../helpers/cache/paymentTypes.cache.js';
import { getCachedServiceTypes } from '../../helpers/cache/serviceTypes.cache.js';
import { getCachedWorkOrderMilestoneTypes } from '../../helpers/cache/workOrderMilestoneTypes.cache.js';
import { getCachedWorkOrderStatuses } from '../../helpers/cache/workOrderStatuses.cache.js';
import { getCachedWorkOrderTypes } from '../../helpers/cache/workOrderTypes.cache.js';
import { i18next } from '../../helpers/i18n.helpers.js';
export default function handler(_request, response) {
    const burialSiteStatuses = getCachedBurialSiteStatuses();
    const commentTypes = getCachedCommentTypes();
    const committalTypes = getCachedCommittalTypes();
    const intermentContainerTypes = getCachedIntermentContainerTypes();
    const intermentDepths = getCachedIntermentDepths();
    const paymentTypes = getCachedPaymentTypes();
    const serviceTypes = getCachedServiceTypes();
    const workOrderMilestoneTypes = getCachedWorkOrderMilestoneTypes();
    const workOrderStatuses = getCachedWorkOrderStatuses();
    const workOrderTypes = getCachedWorkOrderTypes();
    response.render('admin/tables', {
        headTitle: i18next.t('admin:configTableManagement', {
            lng: response.locals.lng
        }),
        burialSiteStatuses,
        commentTypes,
        committalTypes,
        intermentContainerTypes,
        intermentDepths,
        paymentTypes,
        serviceTypes,
        workOrderMilestoneTypes,
        workOrderStatuses,
        workOrderTypes
    });
}
