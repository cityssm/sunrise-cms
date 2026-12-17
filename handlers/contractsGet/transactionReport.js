import { getCachedPaymentTypes } from '../../helpers/cache/paymentTypes.cache.js';
import { i18next } from '../../helpers/i18n.helpers.js';
export default function handler(request, response) {
    response.render('contracts/transactionReport', {
        headTitle: i18next.t('contracts.transactionReport', {
            lng: response.locals.lng
        }),
        paymentTypes: getCachedPaymentTypes()
    });
}
