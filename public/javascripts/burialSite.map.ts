/* eslint-disable @typescript-eslint/no-restricted-types */

import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'
import type * as Leaflet from 'leaflet'

import type {
  BurialSiteForMap,
  BurialSiteMapContract,
  BurialSiteMapResult
} from '../../database/getBurialSitesForMap.js'
import type { DoGetBurialSitesForMapResponse } from '../../handlers/burialSitesPost/doGetBurialSitesForMap.js'

import type { Sunrise } from './types.js'

declare const cityssm: CityssmGlobal

// eslint-disable-next-line @typescript-eslint/naming-convention
declare const bulmaJS: BulmaJS

declare const L: typeof Leaflet

declare const exports: {
  sunrise: Sunrise

  cemeteryId: number

  centerLatitude: number
  centerLongitude: number
}

{
  const { sunrise } = exports

  const initialCemeteryId = Number.isNaN(exports.cemeteryId)
    ? undefined
    : exports.cemeteryId

  const mapElement = document.querySelector('#map--burialSites') as HTMLElement

  const cemeterySelectElement = document.querySelector(
    '#filter--cemeteryId'
  ) as HTMLSelectElement
  const deceasedNameFilterElement = document.querySelector(
    '#filter--deceasedName'
  ) as HTMLInputElement

  const statsMappedElement = document.querySelector(
    '#stats--mapped'
  ) as HTMLElement
  const statsTotalElement = document.querySelector(
    '#stats--total'
  ) as HTMLElement

  let allBurialSites: BurialSiteMapResult['burialSites'] = []

  let leafletMap: Leaflet.Map | undefined
  let markersLayer: Leaflet.LayerGroup | undefined

  // Initialize Leaflet map
  function initializeMap(): void {
    if (leafletMap !== undefined) {
      return
    }

    leafletMap = new L.Map(mapElement, {
      center: [exports.centerLatitude, exports.centerLongitude],
      scrollWheelZoom: true,
      zoom: 11
    })

    new L.TileLayer(sunrise.leafletConstants.tileLayerUrl, {
      attribution: sunrise.leafletConstants.attribution,
      maxZoom: sunrise.leafletConstants.maxZoom
    }).addTo(leafletMap)

    markersLayer = new L.LayerGroup().addTo(leafletMap)
  }

  // Determine marker color based on contract status
  function getMarkerColor(
    contracts: BurialSiteMapContract[],
    currentDate: number
  ): 'green' | 'red' | 'yellow' {
    if (contracts.length === 0) {
      return 'green' // No active contracts
    }

    let hasActivePreneed = false
    let hasActiveNonPreneed = false
    let areAllFuture = true

    for (const contract of contracts) {
      const isFuture = contract.contractStartDate > currentDate

      if (isFuture) {
        continue
      }

      areAllFuture = false

      if (contract.isPreneed) {
        hasActivePreneed = true
      } else {
        hasActiveNonPreneed = true
      }
    }

    if (hasActiveNonPreneed) {
      return 'red' // Has active non-preneed contracts
    }

    if (hasActivePreneed || areAllFuture) {
      return 'yellow' // Preneed or all future contracts
    }

    return 'green' // Default
  }

  // Create popup content for a burial site
  function createPopupContent(site: BurialSiteForMap): string {
    const siteUrl = sunrise.getBurialSiteUrl(site.burialSiteId)

    /* eslint-disable @html-eslint/require-closing-tags */

    let html = /* html */ `
      <div class="content is-small">
        <p class="has-text-weight-bold mb-2">
          <a href="${siteUrl}" target="_blank">
            ${cityssm.escapeHTML(site.burialSiteName === '' ? 'Unnamed Site' : site.burialSiteName)}
          </a>
        </p>
    `

    if (site.contracts.length > 0) {
      html += /* html */ `
        <p class="mb-1">
          <strong>Active/Future Contracts:</strong>
        </p>
        <ul class="mb-0">
      `

      for (const contract of site.contracts) {
        const contractUrl = sunrise.getContractUrl(contract.contractId)

        const deceasedText =
          contract.deceasedNames.length > 0
            ? ` - ${cityssm.escapeHTML(contract.deceasedNames.join(', '))}`
            : ''

        html += /* html */ `
          <li class="is-size-7">
            <a href="${contractUrl}" target="_blank">
              ${cityssm.escapeHTML(contract.contractNumber)}
            </a>
            - ${cityssm.escapeHTML(contract.contractType)}${deceasedText}
          </li>
        `
      }

      html += '</ul>'
    } else {
      html += '<p class="is-size-7 has-text-grey-light">No active contracts</p>'
    }

    html += '</div>'

    /* eslint-enable @html-eslint/require-closing-tags */

    return html
  }

  // Filter burial sites by deceased name
  function filterBurialSites(): BurialSiteForMap[] {
    const deceasedNameFilter = deceasedNameFilterElement.value
      .toLowerCase()
      .trim()

    return deceasedNameFilter === ''
      ? allBurialSites
      : allBurialSites.filter((site) =>
          site.contracts.some((contract) =>
            contract.deceasedNames.some((name) =>
              name.toLowerCase().includes(deceasedNameFilter)
            )
          )
        )
  }

  // Render burial sites on the map
  function renderMap(
    cemeteryLatitude?: number | null,
    cemeteryLongitude?: number | null
  ): void {
    if (markersLayer === undefined || leafletMap === undefined) {
      return
    }

    // Clear existing markers
    markersLayer.clearLayers()

    const filteredSites = filterBurialSites()

    // Get current date for contract status checks
    const currentDate = Math.trunc(
      // eslint-disable-next-line unicorn/max-nested-calls
      Number(cityssm.dateToString(new Date()).replaceAll('-', ''))
    )

    const bounds: Array<[number, number]> = []

    for (const site of filteredSites) {
      if (
        site.burialSiteLatitude === null ||
        site.burialSiteLongitude === null
      ) {
        continue
      }

      const coords: [number, number] = [
        site.burialSiteLatitude,
        site.burialSiteLongitude
      ]
      bounds.push(coords)

      const color = getMarkerColor(site.contracts, currentDate)

      const marker = new L.CircleMarker(coords, {
        color: '#000',
        fillColor: color,

        fillOpacity: 0.7,
        opacity: 1,
        radius: 6,
        weight: 1
      })

      marker.bindPopup(createPopupContent(site))
      marker.addTo(markersLayer)
    }

    // Fit map to show all markers, or center on cemetery if no markers
    if (bounds.length > 0) {
      leafletMap.fitBounds(bounds, {
        maxZoom: 16,
        padding: [50, 50]
      })
    } else if (
      cemeteryLatitude !== null &&
      cemeteryLatitude !== undefined &&
      cemeteryLongitude !== null &&
      cemeteryLongitude !== undefined
    ) {
      // No burial sites with coordinates, center on cemetery
      // eslint-disable-next-line @typescript-eslint/no-magic-numbers
      leafletMap.setView([cemeteryLatitude, cemeteryLongitude], 15)
    }
  }

  // Load burial sites for selected cemetery
  function loadBurialSites(): void {
    const cemeteryId = cemeterySelectElement.value

    if (cemeteryId === '') {
      allBurialSites = []

      if (markersLayer !== undefined) {
        markersLayer.clearLayers()
      }

      statsMappedElement.textContent = '0'
      statsTotalElement.textContent = '0'

      return
    }

    cityssm.postJSON(
      `${sunrise.urlPrefix}/burial-sites/doGetBurialSitesForMap`,
      { cemeteryId },
      (rawResponseJSON: unknown) => {
        // Type uses an interface, causing an error if used directly
        const responseJson = rawResponseJSON as DoGetBurialSitesForMapResponse

        if (responseJson.success) {
          allBurialSites = responseJson.burialSites

          // Update stats
          const mappedCount = allBurialSites.length
          const totalCount = responseJson.totalBurialSites

          statsMappedElement.textContent = mappedCount.toString()
          statsTotalElement.textContent = totalCount.toString()

          renderMap(
            responseJson.cemeteryLatitude,
            responseJson.cemeteryLongitude
          )
        } else {
          bulmaJS.alert({
            contextualColorName: 'danger',
            title: 'Error Loading Burial Sites',

            message: responseJson.errorMessage
          })
        }
      }
    )
  }

  // Initialize
  initializeMap()

  // Event listeners
  cemeterySelectElement.addEventListener('change', loadBurialSites)

  let deceasedNameTimeout: NodeJS.Timeout

  deceasedNameFilterElement.addEventListener('input', () => {
    clearTimeout(deceasedNameTimeout)
    deceasedNameTimeout = setTimeout(() => {
      // When filtering, don't pass cemetery coordinates as we want to keep the current view
      renderMap()
    }, 300)
  })

  // Load initial cemetery if provided
  if (initialCemeteryId !== undefined) {
    loadBurialSites()
  }
}
