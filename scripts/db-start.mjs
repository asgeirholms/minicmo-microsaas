// Starts the databases for working and testing on this computer, and never shares them with another toolbox.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, realpathSync } from 'node:fs'
import { localDatabase, start } from './local-ports.mjs'

const env = { ...process.env, LOCAL_PORTS: start }
const docker = (...args) => execFileSync('docker', args, { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
function stop(...lines) {
  console.error(lines.join('\n'))
  process.exit(1)
}

let name, containers
try {
  name = JSON.parse(docker('compose', 'config', '--format', 'json')).name
  const label = 'com.docker.compose.project'
  containers = docker('ps', '-a', '--format', `{{.Label "${label}"}}\t{{.Label "${label}.working_dir"}}\t{{.Ports}}`)
    .split('\n').filter(Boolean).map((line) => line.split('\t')).map(([project, folder, ports]) => ({ project, folder, ports }))
} catch {
  stop('Docker did not answer. Open Docker, wait until it is ready, and try again.')
}

const uses = (number) => (c) => [4, 5, 6].some((last) => c.ports.includes(`:${number}${last}->`))
const free = () => {
  let number = 555
  while (number === Number(start) || containers.some(uses(number))) number++
  return number
}
const ownPorts = () => [
  `Give this toolbox its own. In .env.local, set LOCAL_PORTS=${free()}`,
  `and use the same number in DATABASE_URL, such as 127.0.0.1:${free()}4 for Postgres or 127.0.0.1:${free()}5 for MySQL.`,
]
const here = realpathSync('.')
const others = containers.filter((c) => !c.folder || !existsSync(c.folder) || realpathSync(c.folder) !== here)

const sameName = others.find((c) => c.project === name && existsSync(c.folder))
if (sameName) stop(`Another folder with the same name already has databases: ${sameName.folder}`, 'Rename this folder, so the two do not share them.')
const samePorts = others.find(uses(start))
if (samePorts) stop(`Another project already uses these ports: ${samePorts.folder || 'one in Docker'}`, ...ownPorts())

const { status } = spawnSync('docker', ['compose', 'up', '-d', '--wait'], { env, stdio: 'inherit' })
if (status !== 0) stop('', 'The databases did not start. If it says that a port or address is in use:', ...ownPorts())
console.log(`\nReady. For this computer, DATABASE_URL in .env.local is one of these:\n  ${localDatabase.postgres('toolbox')}\n  ${localDatabase.mysql('toolbox')}`)
