import { i18next } from '../../helpers/i18n.helpers.js';
export default function handler(_request, response) {
    response.render('dashboard/update-log', {
        headTitle: i18next.t('dashboard.updateLog', { lng: response.locals.lng })
    });
}
