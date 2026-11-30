import { i18next } from '../../helpers/i18n.helpers.js';
export default function handler(_request, response) {
    response.render('admin/audit-log', {
        headTitle: i18next.t('admin:auditLog', { lng: response.locals.lng })
    });
}
