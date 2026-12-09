import fs from 'node:fs/promises'
import path from 'node:path'
import { debuglog } from 'node:util'

import chokidar from 'chokidar'

import { DEBUG_NAMESPACE } from '../debug.config.js'

import { getConfigProperty } from './config.helpers.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:helpers:images`)

const cache: {
  cemeterySvgs: string[] | undefined
} = {
  cemeterySvgs: undefined
}

/*
 * Cemetery SVGs
 */

const cemeterySvgsFolder = path.join(
  getConfigProperty('settings.customizationsPath'),
  'public-internal',
  'images',
  'cemeteries'
)

const cemeterySvgFileExtensions = ['svg']

export async function getCemeterySvgs(): Promise<string[]> {
  if (cache.cemeterySvgs === undefined) {
    try {
      const files = await fs.readdir(cemeterySvgsFolder)

      const svgs: string[] = []

      for (const file of files) {
        const lowerCaseFileName = file.toLowerCase()

        for (const fileExtension of cemeterySvgFileExtensions) {
          if (lowerCaseFileName.endsWith(`.${fileExtension}`)) {
            svgs.push(file)
          }
        }
      }

      cache.cemeterySvgs = svgs
    } catch (error) {
      debug('Error reading cemetery SVGs folder:', error)
      cache.cemeterySvgs = []
    }
  }

  return cache.cemeterySvgs
}

function clearCachedCemeterySvgs(): void {
  debug('Cemetery SVGs folder changed.')
  cache.cemeterySvgs = undefined
}

if (getConfigProperty('settings.cemeteries.refreshImageChanges')) {
  debug('Cemetery SVGs watcher enabled.')

  const cemeteryWatcher = chokidar.watch(cemeterySvgsFolder, {
    ignoreInitial: true,
    persistent: true
  })

  cemeteryWatcher.on('add', clearCachedCemeterySvgs)
  cemeteryWatcher.on('unlink', clearCachedCemeterySvgs)
}
