{
    let _hasUnsavedChanges = false;
    function setUnsavedChanges() {
        if (hasUnsavedChanges()) {
            return;
        }
        _hasUnsavedChanges = true;
        cityssm.enableNavBlocker();
    }
    function clearUnsavedChanges() {
        _hasUnsavedChanges = false;
        cityssm.disableNavBlocker();
    }
    function hasUnsavedChanges() {
        return _hasUnsavedChanges;
    }
    function highlightMap(mapContainerElement, mapKey, contextualClass) {
        let svgId = mapKey;
        let svgElementToHighlight = null;
        while (svgId !== '') {
            svgElementToHighlight = mapContainerElement.querySelector(`#${CSS.escape(svgId)}`);
            if (svgElementToHighlight !== null || !svgId.includes('-')) {
                break;
            }
            svgId = svgId.slice(0, Math.max(0, svgId.lastIndexOf('-')));
        }
        if (svgElementToHighlight === null) {
            return;
        }
        svgElementToHighlight.style.fill = '';
        svgElementToHighlight.classList.add('highlight', `is-${contextualClass}`);
        const childPathElements = svgElementToHighlight.querySelectorAll('path');
        for (const pathElement of childPathElements) {
            pathElement.style.fill = '';
        }
    }
    const coordinatePrecision = 8;
    const leafletConstants = {
        tileLayerUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        defaultZoom: 15,
        maxZoom: 19,
        attribution: '© OpenStreetMap'
    };
    function openLeafletCoordinateSelectorModal(options) {
        const latitude = Number(options.latitudeElement.value);
        const longitude = Number(options.longitudeElement.value);
        let currentMarker;
        cityssm.openHtmlModal('leaflet-selectCoordinate', {
            onshown(modalElement, closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                const mapContainerElement = modalElement.querySelector('.leaflet-map');
                const map = new L.Map(mapContainerElement);
                new L.TileLayer(sunrise.leafletConstants.tileLayerUrl, {
                    attribution: sunrise.leafletConstants.attribution,
                    maxZoom: sunrise.leafletConstants.maxZoom
                }).addTo(map);
                if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
                    const middleLatitude = (Number(options.latitudeElement.min) +
                        Number(options.latitudeElement.max)) /
                        2;
                    const middleLongitude = (Number(options.longitudeElement.min) +
                        Number(options.longitudeElement.max)) /
                        2;
                    const mapCoordinates = [
                        middleLatitude,
                        middleLongitude
                    ];
                    map.setView(mapCoordinates, 5);
                }
                else {
                    const mapCoordinates = [latitude, longitude];
                    map.setView(mapCoordinates, sunrise.leafletConstants.defaultZoom);
                    currentMarker = new L.Marker(mapCoordinates).addTo(map);
                }
                map.on('click', (clickEvent) => {
                    const mapCoordinates = clickEvent.latlng;
                    if (currentMarker !== undefined) {
                        currentMarker.remove();
                    }
                    currentMarker = new L.Marker(mapCoordinates).addTo(map);
                });
                modalElement
                    .querySelector('.is-update-button')
                    ?.addEventListener('click', (clickEvent) => {
                    clickEvent.preventDefault();
                    if (currentMarker !== undefined) {
                        const mapCoordinates = currentMarker.getLatLng();
                        options.latitudeElement.value =
                            mapCoordinates.lat.toFixed(coordinatePrecision);
                        options.longitudeElement.value =
                            mapCoordinates.lng.toFixed(coordinatePrecision);
                        options.callbackFunction(mapCoordinates.lat, mapCoordinates.lng);
                    }
                    closeModalFunction();
                });
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function unlockField(clickEvent) {
        const fieldElement = clickEvent.currentTarget.closest('.field');
        const inputOrSelectElement = fieldElement.querySelector('input, select');
        inputOrSelectElement.classList.remove('is-readonly');
        if (inputOrSelectElement.tagName === 'INPUT') {
            ;
            inputOrSelectElement.readOnly = false;
            inputOrSelectElement.disabled = false;
        }
        else {
            const optionElements = inputOrSelectElement.querySelectorAll('option');
            for (const optionElement of optionElements) {
                optionElement.disabled = false;
            }
        }
        inputOrSelectElement.focus();
    }
    function initializeUnlockFieldButtons(containerElement) {
        const unlockFieldButtonElements = containerElement.querySelectorAll('.is-unlock-field-button');
        for (const unlockFieldButtonElement of unlockFieldButtonElements) {
            unlockFieldButtonElement.addEventListener('click', unlockField);
        }
    }
    function populateAliases(containerElement) {
        const aliasElements = containerElement.querySelectorAll('.alias');
        for (const aliasElement of aliasElements) {
            if (aliasElement.dataset.alias === 'ExternalReceiptNumber') {
                aliasElement.textContent = exports.aliases.externalReceiptNumber;
                break;
            }
        }
    }
    const escapedAliases = Object.freeze({
        ExternalReceiptNumber: cityssm.escapeHTML(exports.aliases.externalReceiptNumber),
        externalReceiptNumber: cityssm.escapeHTML(exports.aliases.externalReceiptNumber.toLowerCase()),
        WorkOrderOpenDate: cityssm.escapeHTML(exports.aliases.workOrderOpenDate),
        workOrderOpenDate: cityssm.escapeHTML(exports.aliases.workOrderOpenDate.toLowerCase()),
        WorkOrderCloseDate: cityssm.escapeHTML(exports.aliases.workOrderCloseDate),
        workOrderCloseDate: cityssm.escapeHTML(exports.aliases.workOrderCloseDate.toLowerCase())
    });
    function getMoveUpDownButtonFieldHTML(upButtonClassNames, downButtonClassNames, isSmall = true) {
        return `
      <div class="field has-addons">
        <div class="control">
          <button
            class="button ${isSmall ? 'is-small' : ''} ${upButtonClassNames}"
            data-direction="up"
            type="button"
            title="Move Up"
          >
            <span class="icon"><i class="fa-solid fa-arrow-up"></i></span>
          </button>
        </div>
        <div class="control">
          <button
            class="button ${isSmall ? 'is-small' : ''} ${downButtonClassNames}"
            data-direction="down"
            type="button"
            title="Move Down"
          >
            <span class="icon"><i class="fa-solid fa-arrow-down"></i></span>
          </button>
        </div>
      </div>
    `;
    }
    function getLoadingParagraphHTML(captionText = 'Loading...') {
        return `
      <p class="has-text-centered has-text-grey">
        <i class="fa-solid fa-5x fa-circle-notch fa-spin"></i><br />
        ${cityssm.escapeHTML(captionText)}
      </p>
    `;
    }
    function getSearchResultsPagerHTML(limit, offset, count) {
        return `
      <div class="level">
        <div class="level-left">
          <div class="level-item has-text-weight-bold">
            Displaying
            ${(offset + 1).toString()}
            to
            ${Math.min(count, limit + offset).toString()}
            of
            ${count.toString()}
          </div>
        </div>
        <div class="level-right is-hidden-print">
          ${offset > 0
            ? `
                <div class="level-item">
                  <button
                    class="button is-rounded is-link is-outlined"
                    data-page="previous"
                    type="button"
                    title="Previous"
                  >
                    <i class="fa-solid fa-arrow-left"></i>
                  </button>
                </div>
              `
            : ''}
          ${limit + offset < count
            ? `
                <div class="level-item">
                  <button
                    class="button is-rounded is-link"
                    data-page="next"
                    type="button"
                    title="Next"
                  >
                    <span>Next</span>
                    <span class="icon"><i class="fa-solid fa-arrow-right"></i></span>
                  </button>
                </div>
              `
            : ''}
        </div>
      </div>
    `;
    }
    const urlPrefix = document.querySelector('main')?.dataset.urlPrefix ?? '';
    function getRecordUrl(recordTypePlural, recordId, isEditLink, hasTimestamp) {
        const urlPieces = [
            `${urlPrefix}/${recordTypePlural}/${recordId.toString()}`
        ];
        if (recordId !== '' && isEditLink) {
            urlPieces.push('/edit');
        }
        if (hasTimestamp) {
            urlPieces.push(`/?t=${Date.now().toString()}`);
        }
        return urlPieces.join('');
    }
    function getCemeteryUrl(cemeteryId = '', isEditLink = false, hasTimestamp = false) {
        return getRecordUrl('cemeteries', cemeteryId, isEditLink, hasTimestamp);
    }
    function getFuneralHomeUrl(funeralHomeId = '', isEditLink = false, hasTimestamp = false) {
        return getRecordUrl('funeral-homes', funeralHomeId, isEditLink, hasTimestamp);
    }
    function getBurialSiteUrl(burialSiteId = '', isEditLink = false, hasTimestamp = false) {
        return getRecordUrl('burial-sites', burialSiteId, isEditLink, hasTimestamp);
    }
    function getContractUrl(contractId = '', isEditLink = false, hasTimestamp = false) {
        return getRecordUrl('contracts', contractId, isEditLink, hasTimestamp);
    }
    function getWorkOrderUrl(workOrderId = '', isEditLink = false, hasTimestamp = false) {
        return getRecordUrl('work-orders', workOrderId, isEditLink, hasTimestamp);
    }
    function getBurialSiteAttachmentUrl(burialSiteAttachmentId, isInline = false) {
        return `${urlPrefix}/burial-sites/attachment/${burialSiteAttachmentId.toString()}?inline=${isInline ? '1' : '0'}`;
    }
    function initializeMinDateUpdate(minDateElement, valueDateElement) {
        valueDateElement.min = minDateElement.value;
        minDateElement.addEventListener('change', () => {
            valueDateElement.min = minDateElement.value;
        });
    }
    const isDynamicsGpIntegrationEnabled = exports.dynamicsGpIntegrationIsEnabled;
    const isPortalIntegrationEnabled = exports.portalIntegrationIsEnabled;
    function applyLocalization(i18nElement) {
        const i18nKey = i18nElement.dataset.i18n ?? '';
        if (i18nKey === '') {
            return;
        }
        const i18nAttribute = i18nElement.dataset.i18nAttribute ?? '';
        if (i18nAttribute === '') {
            i18nElement.textContent = i18next.t(i18nKey);
        }
        else {
            i18nElement.setAttribute(i18nAttribute, i18next.t(i18nKey));
        }
    }
    function localize(element = document.body) {
        if (Object.hasOwn(element.dataset, 'i18n')) {
            applyLocalization(element);
        }
        const elements = element.querySelectorAll('[data-i18n]');
        for (const i18nElement of elements) {
            applyLocalization(i18nElement);
        }
    }
    const sunrise = {
        apiKey: document.querySelector('main')?.dataset.apiKey ?? '',
        dynamicsGpIntegrationIsEnabled: isDynamicsGpIntegrationEnabled,
        portalIntegrationIsEnabled: isPortalIntegrationEnabled,
        urlPrefix,
        highlightMap,
        leafletConstants,
        openLeafletCoordinateSelectorModal,
        initializeUnlockFieldButtons,
        escapedAliases,
        populateAliases,
        localize,
        clearUnsavedChanges,
        hasUnsavedChanges,
        setUnsavedChanges,
        getLoadingParagraphHtml: getLoadingParagraphHTML,
        getMoveUpDownButtonFieldHtml: getMoveUpDownButtonFieldHTML,
        getSearchResultsPagerHtml: getSearchResultsPagerHTML,
        getBurialSiteUrl,
        getCemeteryUrl,
        getContractUrl,
        getFuneralHomeUrl,
        getWorkOrderUrl,
        getBurialSiteAttachmentUrl,
        initializeMinDateUpdate
    };
    exports.sunrise = sunrise;
}
