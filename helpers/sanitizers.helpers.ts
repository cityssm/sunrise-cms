export function sanitizeWorkOrderStatusIconClass(
  workOrderStatusIconClass: string | undefined = ''
): string {
  const iconClass =
    typeof workOrderStatusIconClass === 'string'
      ? workOrderStatusIconClass.trim()
      : ''

  return iconClass === '' ? 'fa-circle' : iconClass
}

export function sanitizeWorkOrderStatusColor(
  workOrderStatusColor: string | undefined = ''
): string {
  const color =
    typeof workOrderStatusColor === 'string'
      ? workOrderStatusColor.trim().replace(/^#/, '')
      : ''

  return /^[0-9a-f]{6}$/i.test(color) ? color : '000000'
}
