import { testUpdate } from '../../../test/_globals.js';
import { checkDeadLinks } from '../../support/deadLinks.js';
import { logAccessibilityViolations, login, logout } from '../../support/index.js';
describe('Burial Sites - GPS Capture', () => {
    beforeEach('Loads page', () => {
        logout();
        login(testUpdate);
        cy.visit('/burial-sites/gps-capture');
        cy.location('pathname').should('equal', '/burial-sites/gps-capture');
    });
    afterEach(logout);
    it('Has no detectable accessibility issues', () => {
        cy.injectAxe();
        cy.checkA11y(undefined, undefined, logAccessibilityViolations);
        checkDeadLinks();
    });
});
