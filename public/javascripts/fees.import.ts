import type { FeeImportRow } from '../../helpers/feeImport.helpers.js'

import type { Sunrise } from './types.js'

declare const exports: {
  sunrise: Sunrise
}

{
  const { sunrise } = exports
  const uploadForm = document.querySelector(
    '#form--feeImportUpload'
  ) as HTMLFormElement
  const previewContainer = document.querySelector(
    '#container--feeImportPreview'
  ) as HTMLElement
  const rowsElement = document.querySelector(
    '#table--feeImportRows'
  ) as HTMLTableSectionElement
  const uploadErrorElement = document.querySelector(
    '#feeImport--uploadError'
  ) as HTMLElement
  const importErrorElement = document.querySelector(
    '#feeImport--error'
  ) as HTMLElement

  let rows: FeeImportRow[] = []

  function addInput(
    cell: HTMLTableCellElement,
    property: keyof FeeImportRow,
    type = 'text'
  ): HTMLInputElement {
    const input = document.createElement('input')
    input.className = 'input is-small'
    input.type = type
    input.dataset.property = property
    cell.append(input)
    return input
  }

  function renderRows(): void {
    rowsElement.replaceChildren()

    for (const row of rows) {
      const tableRow = document.createElement('tr')
      if (row.errors.length > 0) {
        tableRow.classList.add('has-background-danger-light')
      }

      const skipCell = tableRow.insertCell()
      const skipInput = document.createElement('input')
      skipInput.type = 'checkbox'
      skipInput.checked = row.skip ?? false
      skipInput.addEventListener('change', () => {
        row.skip = skipInput.checked
      })
      skipCell.append(skipInput)

      const categoryInput = addInput(tableRow.insertCell(), 'feeCategory')
      categoryInput.value = row.feeCategory

      const groupedInput = addInput(
        tableRow.insertCell(),
        'isGroupedFee',
        'checkbox'
      )
      groupedInput.checked = row.isGroupedFee === '1'

      const nameInput = addInput(tableRow.insertCell(), 'feeName')
      nameInput.value = row.feeName

      const descriptionInput = addInput(
        tableRow.insertCell(),
        'feeDescription'
      )
      descriptionInput.value = row.feeDescription

      const accountInput = addInput(tableRow.insertCell(), 'feeAccount')
      accountInput.value = row.feeAccount

      const quantityInput = addInput(
        tableRow.insertCell(),
        'includeQuantity',
        'checkbox'
      )
      quantityInput.checked = row.includeQuantity === '1'

      const unitInput = addInput(tableRow.insertCell(), 'quantityUnit')
      unitInput.value = row.quantityUnit

      const amountInput = addInput(
        tableRow.insertCell(),
        'feeAmount',
        'number'
      )
      amountInput.step = '0.01'
      amountInput.value = row.feeAmount

      const taxInput = addInput(
        tableRow.insertCell(),
        'taxPercentage',
        'number'
      )
      taxInput.step = '0.01'
      taxInput.value = row.taxPercentage

      const errorCell = tableRow.insertCell()
      errorCell.className = 'has-text-danger'
      errorCell.textContent = row.errors.join(' ')

      rowsElement.append(tableRow)
    }
  }

  uploadForm.addEventListener('submit', (event) => {
    event.preventDefault()
    uploadErrorElement.textContent = ''

    const formData = new FormData(uploadForm)
    void fetch(`${sunrise.urlPrefix}/admin/fees/import/preview`, {
      method: 'POST',
      headers: {
        'x-csrf-token':
          document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content') ?? ''
      },
      body: formData
    })
      .then(async (response) => {
        const result = (await response.json()) as {
          errorMessage?: string
          rows?: FeeImportRow[]
          success: boolean
        }

        if (!result.success) {
          uploadErrorElement.textContent =
            result.errorMessage ?? 'Unable to preview this CSV file.'
          return
        }

        rows = result.rows ?? []
        renderRows()
        previewContainer.classList.remove('is-hidden')
      })
      .catch(() => {
        uploadErrorElement.textContent = 'Unable to preview this CSV file.'
      })
  })

  ;(
    document.querySelector('#button--feeImport') as HTMLButtonElement
  ).addEventListener('click', () => {
    importErrorElement.textContent = ''

    const rowElements = rowsElement.querySelectorAll('tr')

    rowElements.forEach((rowElement, index) => {
      rowElement.querySelectorAll<HTMLInputElement>('[data-property]').forEach(
        (input) => {
          const property = input.dataset.property as keyof FeeImportRow
          ;(rows[index] as unknown as Record<string, unknown>)[property] =
            input.type === 'checkbox'
              ? input.checked
                ? '1'
                : ''
              : input.value
        }
      )
    })

    const deleteExistingFees = (
      document.querySelector('#feeImport--deleteExisting') as HTMLInputElement
    ).checked

    void fetch(`${sunrise.urlPrefix}/admin/fees/import/doImport`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token':
          document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content') ?? ''
      },
      body: JSON.stringify({
        deleteExistingFees,
        rows
      })
    })
      .then(async (response) => {
        if (response.redirected) {
          window.location.assign(response.url)
          return
        }

        const result = (await response.json()) as {
          errorMessage?: string
          rows?: FeeImportRow[]
        }
        if (result.rows !== undefined) {
          rows = result.rows
          renderRows()
        }
        importErrorElement.textContent =
          result.errorMessage ?? 'Unable to import the fees.'
      })
      .catch(() => {
        importErrorElement.textContent = 'Unable to import the fees.'
      })
  })
}
