/* eslint-disable promise/always-return */

import { testUpdate } from '../../../test/_globals.js'
import type { BurialSite } from '../../../types/record.types.js'
import { checkDeadLinks } from '../../support/deadLinks.js'
import {
  logAccessibilityViolations,
  login,
  logout
} from '../../support/index.js'
import { minimumNavigationDelayMillis } from '../../support/timeouts.js'

const burialSiteNameSegment3Length = 4

describe('Burial Sites - Update', () => {
  beforeEach('Loads page', () => {
    logout()
    login(testUpdate)
  })

  afterEach(logout)

  it('Has a "Create" link on the Burial Site Search', () => {
    cy.visit('/burial-sites')
    cy.location('pathname').should('equal', '/burial-sites')

    cy.injectAxe()
    cy.checkA11y(undefined, undefined, logAccessibilityViolations)

    checkDeadLinks()

    cy.get("a[href$='/burial-sites/new']").should('exist')
  })

  it('Creates a New Burial Site', () => {
    cy.visit('/burial-sites/new', {
      retryOnStatusCodeFailure: true
    })

    cy.log('Check the accessibility')

    cy.injectAxe()
    cy.checkA11y(undefined, undefined, logAccessibilityViolations)

    checkDeadLinks()

    cy.log('Populate the fields')

    cy.fixture('burialSite.json').then(
      (burialSiteData: Partial<BurialSite>) => {
        // Select the first available cemetery
        cy.get("select[name='cemeteryId'] option")
          .should('have.length.at.least', 2)
          .eq(1)
          .invoke('val')
          .then((cemeteryId) => {
            cy.get("select[name='cemeteryId']").select(cemeteryId as string)
          })

        // Select the first available burial site type
        cy.get("select[name='burialSiteTypeId'] option")
          .should('have.length.at.least', 2)
          .eq(1)
          .invoke('val')
          .then((burialSiteTypeId) => {
            cy.get("select[name='burialSiteTypeId']").select(
              burialSiteTypeId as string
            )
          })

        // Fill in burial site name segments
        if (burialSiteData.burialSiteNameSegment1 !== undefined) {
          cy.get("input[name='burialSiteNameSegment1']")
            .clear()
            .type(burialSiteData.burialSiteNameSegment1)
        }

        if (burialSiteData.burialSiteNameSegment2 !== undefined) {
          cy.get("input[name='burialSiteNameSegment2']")
            .clear()
            .type(burialSiteData.burialSiteNameSegment2)
        }

        cy.get("input[name='burialSiteNameSegment3']")
          .clear()
          .type(
            // eslint-disable-next-line unicorn/max-nested-calls
            String(Math.floor(Date.now() / 1000)).slice(
              -burialSiteNameSegment3Length
            )
          )

        // Fill in capacities
        if (
          burialSiteData.bodyCapacity !== null &&
          burialSiteData.bodyCapacity !== undefined
        ) {
          cy.get("input[name='bodyCapacity']")
            .clear()
            .type(String(burialSiteData.bodyCapacity))
        }

        if (
          burialSiteData.crematedCapacity !== null &&
          burialSiteData.crematedCapacity !== undefined
        ) {
          cy.get("input[name='crematedCapacity']")
            .clear()
            .type(String(burialSiteData.crematedCapacity))
        }

        if (
          burialSiteData.burialSiteLatitude !== null &&
          burialSiteData.burialSiteLatitude !== undefined
        ) {
          cy.get("input[name='burialSiteLatitude']")
            .clear()
            .type(String(burialSiteData.burialSiteLatitude))
        }

        if (
          burialSiteData.burialSiteLongitude !== null &&
          burialSiteData.burialSiteLongitude !== undefined
        ) {
          cy.get("input[name='burialSiteLongitude']")
            .clear()
            .type(String(burialSiteData.burialSiteLongitude))
        }
      }
    )

    cy.log('Submit the form')

    cy.get('#form--burialSite').submit().wait(minimumNavigationDelayMillis)

    cy.location('pathname')
      .should('not.contain', '/new')
      .should('contain', '/edit')

    cy.fixture('burialSite.json').then(
      (burialSiteData: Partial<BurialSite>) => {
        // Verify the form values are persisted
        if (burialSiteData.burialSiteNameSegment1 !== undefined) {
          cy.get("input[name='burialSiteNameSegment1']").should(
            'have.value',
            burialSiteData.burialSiteNameSegment1
          )
        }

        if (burialSiteData.burialSiteNameSegment2 !== undefined) {
          cy.get("input[name='burialSiteNameSegment2']").should(
            'have.value',
            burialSiteData.burialSiteNameSegment2
          )
        }

        if (
          burialSiteData.bodyCapacity !== null &&
          burialSiteData.bodyCapacity !== undefined
        ) {
          cy.get("input[name='bodyCapacity']").should(
            'have.value',
            String(burialSiteData.bodyCapacity)
          )
        }

        if (
          burialSiteData.crematedCapacity !== null &&
          burialSiteData.crematedCapacity !== undefined
        ) {
          cy.get("input[name='crematedCapacity']").should(
            'have.value',
            String(burialSiteData.crematedCapacity)
          )
        }

        if (
          burialSiteData.burialSiteLatitude !== null &&
          burialSiteData.burialSiteLatitude !== undefined
        ) {
          cy.get("input[name='burialSiteLatitude']").should(
            'have.value',
            String(burialSiteData.burialSiteLatitude)
          )
        }

        if (
          burialSiteData.burialSiteLongitude !== null &&
          burialSiteData.burialSiteLongitude !== undefined
        ) {
          cy.get("input[name='burialSiteLongitude']").should(
            'have.value',
            String(burialSiteData.burialSiteLongitude)
          )
        }
      }
    )

    cy.log('Open the Audit Log modal and verify at least one entry')

    const moreOptionsSelector = '[data-cy="dropdown--moreOptions"]'

    cy.get(moreOptionsSelector).find('.dropdown-trigger button').click()

    cy.get(moreOptionsSelector).find('.is-view-audit-log-button').click()

    cy.get('#modal--recordAuditLog').should('be.visible')

    cy.get('#container--recordAuditLog tbody tr').should(
      'have.length.at.least',
      1
    )

    cy.get('#modal--recordAuditLog .is-close-modal-button').first().click()
  })
})
