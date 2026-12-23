export function sanitizeWorkOrderStatusIconClass(workOrderStatusIconClass = '') {
    const iconClass = typeof workOrderStatusIconClass === 'string'
        ? workOrderStatusIconClass.trim()
        : '';
    return iconClass === '' ? 'fa-circle' : iconClass;
}
export function sanitizeWorkOrderStatusColor(workOrderStatusColor = '') {
    const color = typeof workOrderStatusColor === 'string'
        ? workOrderStatusColor.trim().replace(/^#/, '')
        : '';
    return /^[0-9a-f]{6}$/i.test(color) ? color : '000000';
}
