import { getLang } from '../../i18n'
import { loadWithRetry } from '../../utils/lazyRetry'
import type { StoredData } from '../storage.service'

// Web Worker'da yaratish (asosiy oqim band bo'lmaydi); Worker bo'lmasa yoki xato bersa — odatdagidek shu oqimda
function inWorker(now: Date): Promise<StoredData> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    const timer = window.setTimeout(() => {
      worker.terminate()
      reject(new Error('timeout'))
    }, 10_000)
    worker.onmessage = (event: MessageEvent<StoredData>) => {
      window.clearTimeout(timer)
      worker.terminate()
      resolve(event.data)
    }
    worker.onerror = () => {
      window.clearTimeout(timer)
      worker.terminate()
      reject(new Error('worker'))
    }
    worker.postMessage({ now: now.getTime(), lang: getLang() })
  })
}

// Demo generatorini kerak bo'lganda yuklash (tarmoq uzilsa bir marta qayta urinadi)
export async function loadDemoData(now: Date = new Date()): Promise<StoredData> {
  if (typeof Worker === 'function' && import.meta.env.PROD) {
    try {
      return await inWorker(now)
    } catch {
      // pastda — shu oqimda
    }
  }
  const module = await loadWithRetry(() => import('./data'))
  return module.createMockData(now)
}
