export function experiment(id) {
  if (id !== 'network-0') return ''
  return `<section class="experiment"><h3>Decide who can read a document</h3>
    <p>A document service accepts calls from its gateway on behalf of workspace members. Change the evidence available for one request.</p>
    <label><input type="checkbox" id="private" checked> The request comes from a private address.</label>
    <label><input type="checkbox" id="gateway" checked> The service authenticated its gateway.</label>
    <label><input type="checkbox" id="account" checked> The user identity was verified.</label>
    <label><input type="checkbox" id="member"> The user has read access in this workspace.</label>
    <p id="observation" role="status"></p>
    <small>Toggle the private address by itself. Does the decision change?</small></section>`
}
export function observe() {
  const result = document.querySelector('#observation')
  if (!result) return
  const rules = [
    ['gateway', 'The calling workload has not been verified.'],
    ['account', 'The service cannot establish who is requesting access.'],
    ['member', 'The user lacks read permission in this workspace.'],
  ]
  const missing = rules.find(([id]) => !document.getElementById(id).checked)
  result.textContent = missing
    ? 'Deny. ' + missing[1]
    : 'Allow. The gateway, user identity and permission checks all passed.'
}
