/** @param {string | undefined} raw */
function policyUrl(raw) {
  if (!raw || !/^https:\/\/[^/?#\s]+\/[^\s]*$/i.test(raw)) return null;
  try {
    const url = new URL(raw);
    if (
      url.username ||
      url.password ||
      url.search ||
      url.port ||
      !/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(url.hostname) ||
      /(^|\.)(example\.(com|net|org)|localhost|local|test|invalid|example)$/i.test(
        url.hostname,
      )
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}
module.exports = { policyUrl };
