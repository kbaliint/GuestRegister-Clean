import { isDemo } from '../../shared/demo';
import type { Department, Person } from '../../stores/sysapi/types/sys-api';
import type { HostDepartment } from '../types/guest-registration';

// Sys API department codes and the registration database's organization codes
// belong to different systems. Never use a person's DepID as a local database ID.
const organizationCodes: Record<string, string> = {
  '1002': 'IT',
  '1003': 'HR',
  '1001': 'FINANCE',
  '1004': 'GA',
  '1005': 'SCM',
  '1006': 'WAREHOUSE',
  '1007': 'SALES',
  '1011': 'DIRECTOR_MANUFACTURING',
  '1000': 'DIRECTOR_FINANCE',
  '1012': 'MAINTENANCE',
  '1013': 'PRODUCTION',
  '2005': 'INDIRECT_PRODUCTION',
  '2006': 'MATERIALS_MANAGEMENT',
  '1016': 'QC_LAB',
  '1017': 'QC_CLEANING',
  '1014': 'DIRECTOR_RD',
  '1015': 'QA_QC',
  '1018': 'RD',
  '1019': 'PURCHASING',
  '100-1': 'SITE',
  '102': 'PROVIM',
  '104': 'SECURITAS',
  '106': 'DOLNAU',
  '109': 'TRENKWALDER',
  '114': 'FUTURE_FM',
  '1020': 'KAIZEN',
  '111': 'HUMANIA',
  '112': 'VIAPAN',
  '115': 'TAKEPSZOLG',
  '1010': 'DIRECTOR_KAIZEN_INVESTMENT',
  '116': 'PROHUMAN',
  '1022': 'SUSTAINABILITY',
  '1023': 'PROJECT_DEPARTMENT',
  '1024': 'PCB_PROJECT',
  '117': 'HUNGECLIPSE',
  '113': 'OCCUPATIONAL_SAFETY',
  '118': 'MONTIVIZ',
  // Production teams share the local Production department.
  '201': 'PRODUCTION', '202': 'PRODUCTION', '203': 'PRODUCTION',
  '204': 'PRODUCTION', '205': 'PRODUCTION', '207': 'PRODUCTION',
  '208': 'PRODUCTION', '209': 'PRODUCTION', '210': 'PRODUCTION',
  '212': 'PRODUCTION', '213': 'PRODUCTION', '214': 'PRODUCTION',
};

const demoOrganizationCodes: Record<string, string> = {
  'DEMO-IT': 'IT',
  'DEMO-HR': 'HR',
  'DEMO-LOG': 'SCM',
  'DEMO-QA': 'QA_QC',
};

export function findHostDepartmentId(
  person: Person | null,
  departments: Department[],
  hostDepartments: HostDepartment[],
): number | null {
  if (person?.DepID == null) return null;
  const department = departments.find(item => item.ID === person.DepID);
  if (!department) return null;
  const code = isDemo
  ? demoOrganizationCodes[department.Code]
  : organizationCodes[department.Code];
  if (!code) return null;
  const matches = hostDepartments.filter(item => item.organizationCode === code);
  return matches.length === 1 ? matches[0]!.id : null;
}
