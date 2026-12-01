// Demo markaz ma'lumoti alohida oqimda (Web Worker) yaratiladi: telefonda ~0,3 s ishlaydi — sahifa shu vaqtda qotib
// qolmasin (services/demo/load.ts)
import { createMockData } from './data'

self.onmessage = (event: MessageEvent<{ now: number; lang: 'uz' | 'ru' }>) => {
  self.postMessage(createMockData(new Date(event.data.now), event.data.lang))
}
