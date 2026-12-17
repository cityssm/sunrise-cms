import getUsers from '../../database/getUsers.js';
import updateUser from '../../database/updateUser.js';
export default function handler(request, response) {
    const { username, permissionField } = request.body;
    if (!username || !permissionField) {
        response.status(400).json({
            success: false,
            message: 'User name and permission field are required'
        });
        return;
    }
    const validPermissions = [
        'isActive',
        'canUpdateCemeteries',
        'canUpdateContracts',
        'canUpdateTransactions',
        'canUpdateWorkOrders',
        'isAdmin'
    ];
    if (!validPermissions.includes(permissionField)) {
        response.status(400).json({
            success: false,
            message: 'Invalid permission field'
        });
        return;
    }
    try {
        const users = getUsers();
        const currentUser = users.find((u) => u.username === username);
        if (!currentUser) {
            response.status(404).json({
                success: false,
                message: 'User not found'
            });
            return;
        }
        const updateForm = {
            username,
            isActive: permissionField === 'isActive'
                ? !currentUser.isActive
                : currentUser.isActive,
            canUpdateCemeteries: permissionField === 'canUpdateCemeteries'
                ? !currentUser.canUpdateCemeteries
                : currentUser.canUpdateCemeteries,
            canUpdateContracts: permissionField === 'canUpdateContracts'
                ? !currentUser.canUpdateContracts
                : currentUser.canUpdateContracts,
            canUpdateTransactions: permissionField === 'canUpdateTransactions'
                ? !currentUser.canUpdateTransactions
                : currentUser.canUpdateTransactions,
            canUpdateWorkOrders: permissionField === 'canUpdateWorkOrders'
                ? !currentUser.canUpdateWorkOrders
                : currentUser.canUpdateWorkOrders,
            isAdmin: permissionField === 'isAdmin'
                ? !currentUser.isAdmin
                : currentUser.isAdmin
        };
        const success = updateUser(updateForm, request.session.user);
        if (success) {
            const updatedUsers = getUsers();
            response.json({
                success: true,
                message: 'Permission updated successfully',
                users: updatedUsers
            });
        }
        else {
            response.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
    }
    catch (error) {
        response.status(500).json({
            success: false,
            message: error instanceof Error ? error.message : 'Failed to update permission'
        });
    }
}
