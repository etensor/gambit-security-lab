import {
  Network,
  Fingerprint,
  CodeXml,
  PackageCheck,
  Cloud,
  Database,
  ScanLine,
  Siren,
} from 'lucide'
export const subject = 'Cybersecurity'
export const key = 'gambit-security-v1'
export const icons = [Network, Fingerprint, CodeXml, PackageCheck, Cloud, Database, ScanLine, Siren]
export const placeholder = 'e.g. Audit logging'
export const prompt =
  'What asset needs protection? Identify the allowed actors, the boundary they cross and the control that enforces the policy.'
export const challenge =
  'Sketch a defensive scenario. How would you verify the control and detect a failure?'
export const rubric =
  'Check that your scenario specifies an asset, a policy, an enforcement point, a test of expected behavior and one observable signal of failure.'
