import { testView } from '../../../test/_globals.js';
import { checkDeadLinks } from '../../support/deadLinks.js';
import { logAccessibilityViolations, login, logout } from '../../support/index.js';
import { minimumNavigationDelayMillis } from '../../support/timeouts.js';
describe('Read Only User', () => {
    beforeEach(() => {
        logout();
        login(testView);
    });
    afterEach(logout);
    it('Has a Read Only User dashboard', () => {
        cy.visit('/dashboard');
        cy.log('Has no detectable accessibility issues');
        cy.injectAxe();
        cy.checkA11y(undefined, undefined, logAccessibilityViolations);
        checkDeadLinks();
        cy.log('Has no links to new areas');
        cy.get("a[href*='/new']").should('not.exist');
        cy.log('Has no links to admin areas');
        cy.get("a[href*='/admin']").should('not.exist');
    });
    it('Has no link to create cemeteries on Cemetery Search', () => {
        cy.visit('/cemeteries');
        cy.get("a[href*='/new']").should('not.exist');
    });
    it('Redirects to Dashboard when attempting to create or update a cemetery', () => {
        cy.visit('/cemeteries/new').wait(minimumNavigationDelayMillis);
        cy.location('pathname').should('not.contain', 'new');
        cy.visit('/cemeteries/1/edit').wait(minimumNavigationDelayMillis);
        cy.location('pathname').should('not.contain', 'edit');
    });
    it('Has no link to create burial sites on Burial Site Search', () => {
        cy.visit('/burial-sites');
        cy.get("a[href*='/new']").should('not.exist');
        cy.get("a[href*='/creator']").should('not.exist');
        cy.get("a[href*='/gps-capture']").should('not.exist');
    });
    it('Redirects to Dashboard when attempting to create or update a burial site', () => {
        cy.visit('/burial-sites/new');
        cy.location('pathname').should('not.contain', 'new');
        cy.visit('/burial-sites/1/edit');
        cy.location('pathname').should('not.contain', 'edit');
        cy.visit('/burial-sites/creator');
        cy.location('pathname').should('not.contain', 'creator');
        cy.visit('/burial-sites/gps-capture');
        cy.location('pathname').should('not.contain', 'gps-capture');
    });
    it('Has no link to create contracts on Contract Search', () => {
        cy.visit('/contracts');
        cy.get("a[href*='/new']").should('not.exist');
    });
    it('Redirects to Dashboard when attempting to create or update a contract', () => {
        cy.visit('/contracts/new');
        cy.location('pathname').should('not.contain', 'new');
        cy.visit('/contracts/1/edit');
        cy.location('pathname').should('not.contain', 'edit');
    });
    it('Has no link to create work orders on Work Order Search', () => {
        cy.visit('/work-orders');
        cy.get("a[href*='/new']").should('not.exist');
    });
    it('Redirects to Dashboard when attempting to create a work order', () => {
        cy.visit('/work-orders/new');
        cy.location('pathname').should('not.contain', 'new');
        cy.visit('/work-orders/1/edit');
        cy.location('pathname').should('not.contain', 'edit');
    });
    it('Redirects to Dashboard when attempting to access admin sections', () => {
        const adminPaths = [
            '/admin/fees',
            '/admin/contract-types',
            '/admin/burial-site-types',
            '/admin/tables',
            '/admin/users',
            '/admin/settings',
            '/admin/database',
            '/admin/audit-log'
        ];
        for (const adminPath of adminPaths) {
            cy.visit(adminPath, {
                retryOnNetworkFailure: true
            }).wait(minimumNavigationDelayMillis);
            cy.location('pathname').should('not.contain', '/admin');
        }
    });
    it('Redirects to Dashboard when attempting to access the login page while authenticated', () => {
        cy.visit('/login');
        cy.location('pathname').should('not.contain', '/login');
    });
});
