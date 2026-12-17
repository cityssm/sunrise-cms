import type { Request, Response } from 'express'

import updateUser from '../../database/updateUser.js'

export type DoUpdateUserResponse = { message: string; success: boolean }

export default function handler(
  request: Request,
  response: Response<DoUpdateUserResponse>
): void {
  const {
    username,

    canUpdateCemeteries = '0',
    canUpdateContracts = '0',
    canUpdateTransactions = '0',
    canUpdateWorkOrders = '0',
    isAdmin = '0',

    isActive = '0'
  } = request.body as {
    username: string

    canUpdateCemeteries?: string
    canUpdateContracts?: string
    canUpdateTransactions?: string
    canUpdateWorkOrders?: string
    isAdmin?: string

    isActive?: string
  }

  try {
    const success = updateUser(
      {
        username,

        canUpdateCemeteries: canUpdateCemeteries === '1',
        canUpdateContracts: canUpdateContracts === '1',
        canUpdateTransactions: canUpdateTransactions === '1',
        canUpdateWorkOrders: canUpdateWorkOrders === '1',

        isAdmin: isAdmin === '1',

        isActive: isActive === '1'
      },
      request.session.user as User
    )

    if (success) {
      response.json({
        message: 'User updated successfully',
        success: true
      })
    } else {
      response.status(404).json({
        message: 'User not found',
        success: false
      })
    }
  } catch (error) {
    response.status(500).json({
      message: error instanceof Error ? error.message : 'Failed to update user',
      success: false
    })
  }
}
