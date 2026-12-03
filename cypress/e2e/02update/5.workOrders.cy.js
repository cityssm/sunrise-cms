import { testUpdate } from '../../../test/_globals.js';
import { checkDeadLinks } from '../../support/deadLinks.js';
import { logAccessibilityViolations, login, logout } from '../../support/index.js';
import { minimumNavigationDelayMillis } from '../../support/timeouts.js';
describe('Work Orders - Update', () => {
    beforeEach(() => {
        logout();
        login(testUpdate);
    });
    afterEach(logout);
    it('Has a "Create" link on the Work Order Search', () => {
        cy.visit('/work-orders', {
            retryOnNetworkFailure: true
        });
        cy.location('pathname').should('equal', '/work-orders');
        cy.get("a[href$='/work-orders/new']").should('exist');
    });
    it('Shows milestone conflicts and schedule warnings when creating', () => {
        cy.intercept('POST', '**/work-orders/doGetWorkOrderMilestones', {
            body: {
                statHolidayDateStrings: [],
                workDayRanges: {},
                workOrderMilestones: [
                    { workOrderMilestoneTimeString: '09:00' },
                    { workOrderMilestoneTimeString: '10:00' }
                ]
            },
            statusCode: 200
        }).as('getConflictingMilestones');
        cy.visit('/work-orders/new', {
            retryOnNetworkFailure: true
        });
        cy.get('#panel--milestones input[id^="workOrderCreate--workOrderMilestoneId_"]')
            .first()
            .check();
        cy.wait('@getConflictingMilestones');
        cy.get('#panel--milestones p[id^="workOrderCreate--workOrderMilestoneDateTimeMessage_"]')
            .first()
            .should('contain.text', 'There are 2 potentially conflicting milestones')
            .as('milestoneMessage');
        cy.get('#panel--milestones input[id^="workOrderCreate--workOrderMilestoneTimeString_"]')
            .first()
            .invoke('val', '09:00')
            .trigger('change');
        cy.wait('@getConflictingMilestones');
        cy.get('@milestoneMessage').should('contain.text', '1 of these milestones is at the same time');
        cy.get('#panel--milestones input[id^="workOrderCreate--workOrderMilestoneTimeString_"]')
            .first()
            .invoke('val', '00:00')
            .trigger('change');
        cy.wait('@getConflictingMilestones');
        cy.get('@milestoneMessage').should('contain.text', 'Milestone time is outside of regular work hours');
        cy.get('#panel--milestones')
            .invoke('attr', 'data-work-order-stat-holiday-dates')
            .then((dateStringsJson) => {
            if (dateStringsJson === undefined) {
                throw new Error('Missing stat holiday dates');
            }
            const dateStrings = JSON.parse(dateStringsJson);
            expect(dateStrings).to.have.length.greaterThan(0);
            return cy
                .get('#panel--milestones input[id^="workOrderCreate--workOrderMilestoneDateString_"]')
                .first()
                .invoke('val', dateStrings[0])
                .trigger('change');
        });
        cy.wait('@getConflictingMilestones');
        cy.get('@milestoneMessage').should('contain.text', 'Milestone date falls on a configured stat holiday');
    });
    it('Creates a New Work Order', () => {
        cy.visit('/work-orders/new', {
            retryOnNetworkFailure: true
        });
        cy.location('pathname').should('equal', '/work-orders/new');
        cy.injectAxe();
        cy.checkA11y(undefined, undefined, logAccessibilityViolations);
        checkDeadLinks();
        cy.log('Submit the form using defaults');
        cy.get('#form--workOrderEdit').submit().wait(minimumNavigationDelayMillis);
        cy.location('pathname')
            .should('not.contain', '/new')
            .should('contain', '/edit');
        cy.log('Check for accessibility issues');
        cy.injectAxe();
        cy.checkA11y(undefined, undefined, logAccessibilityViolations);
        checkDeadLinks();
        cy.log('Print the work order');
        cy.get('button[data-cy="print"]').click();
        cy.get('.dropdown.is-active a').first().should('exist').click();
        cy.log('Open the Audit Log modal and verify at least one entry');
        const moreOptionsSelector = '[data-cy="dropdown--moreOptions"]';
        cy.get(moreOptionsSelector).find('.dropdown-trigger button').click();
        cy.get(moreOptionsSelector).find('.is-view-audit-log-button').click();
        cy.get('#modal--recordAuditLog').should('be.visible');
        cy.get('#container--recordAuditLog tbody tr').should('have.length.at.least', 1);
        cy.get('#modal--recordAuditLog .is-close-modal-button').first().click();
    });
});
