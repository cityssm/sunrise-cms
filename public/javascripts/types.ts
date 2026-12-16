export type Sunrise = {
  apiKey: string
  urlPrefix: string

  highlightMap: (
    mapContainerElement: HTMLElement,
    mapKey: string,
    contextualClass: 'danger' | 'success'
  ) => void

  leafletConstants: {
    tileLayerUrl: string

    defaultZoom: number
    maxZoom: number

    attribution: string
  }

  openLeafletCoordinateSelectorModal: (options: {
    latitudeElement: HTMLInputElement
    longitudeElement: HTMLInputElement

    callbackFunction: (latitude: number, longitude: number) => void
  }) => void

  initializeUnlockFieldButtons: (containerElement: HTMLElement) => void

  populateAliases: (containerElement: HTMLElement) => void

  escapedAliases: {
    ExternalReceiptNumber: string
    externalReceiptNumber: string
    WorkOrderCloseDate: string
    workOrderCloseDate: string
    WorkOrderOpenDate: string
    workOrderOpenDate: string
  }

  localize: (element?: HTMLElement) => void

  dynamicsGpIntegrationIsEnabled: boolean
  portalIntegrationIsEnabled: boolean

  clearUnsavedChanges: () => void
  hasUnsavedChanges: () => boolean
  setUnsavedChanges: () => void

  getLoadingParagraphHtml: (captionText?: string) => string
  getMoveUpDownButtonFieldHtml: (
    upButtonClassNames: string,
    downButtonClassNames: string,
    isSmall?: boolean
  ) => string
  getSearchResultsPagerHtml: (
    limit: number,
    offset: number,
    count: number
  ) => string

  getBurialSiteUrl: (
    burialSiteId?: number | string,
    isEditLink?: boolean,
    hasTimestamp?: boolean
  ) => string
  getCemeteryUrl: (
    cemeteryId?: number | string,
    isEditLink?: boolean,
    hasTimestamp?: boolean
  ) => string
  getContractUrl: (
    contractId?: number | string,
    isEditLink?: boolean,
    hasTimestamp?: boolean
  ) => string
  getFuneralHomeUrl: (
    funeralHomeId?: number | string,
    isEditLink?: boolean,
    hasTimestamp?: boolean
  ) => string
  getWorkOrderUrl: (
    workOrderId?: number | string,
    isEditLink?: boolean,
    hasTimestamp?: boolean
  ) => string

  getBurialSiteAttachmentUrl: (
    burialSiteAttachmentId: number | string,
    isInline?: boolean
  ) => string

  initializeMinDateUpdate: (
    minDateElement: HTMLInputElement,
    valueDateElement: HTMLInputElement
  ) => void
}
