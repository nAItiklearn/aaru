import { meshChunk } from './mesher'
self.onmessage = ({ data: [x, z] }) => {
  const result = meshChunk(x, z)
  self.postMessage(result, { transfer: Object.values(result).map((a) => a.buffer) })
}
