import { requireTool } from '@/lib/session'

export default async function Signature() {
  await requireTool('signature')
  return <h1>Signature is being built</h1>
}
