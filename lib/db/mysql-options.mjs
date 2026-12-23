/**
 * Connection options for MySQL and MariaDB.
 * MySQL 8 may ask for a key exchange. That is only safe without encryption when the database is on this same machine.
 * @param {string} url
 */
export function mysqlOptions(url) {
  const uri = url.replace(/^mariadb:/, 'mysql:')
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(uri).hostname)
  return { uri, timezone: 'Z', allowPublicKeyRetrieval: local }
}
