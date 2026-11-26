export const REPORT_TIME_ZONE = 'Europe/Budapest';

export function reportWindow(now: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: REPORT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
  }).formatToParts(now);
  const part = (name: string) =>
    parts.find((value) => value.type === name)!.value;
  const start = `${part('year')}-${part('month')}-${part('day')}`;
  const end = new Date(`${start}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  return {
    start,
    end: end.toISOString().slice(0, 10),
    due: Number(part('hour')) === 6 && Number(part('minute')) === 30,
  };
}

export interface ReportGuest {
  lastName: string;
  firstName: string;
  companyName: string;
  requiresPlantAccess: boolean;
  requiresVisitorCorridor: boolean;
  arrivalAt: Date;
  departureAt: Date | null;
  hostPersonName: string | null;
  visitPurpose: { nameHu: string };
  hostDepartment: { nameHu: string };
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        character
      ]!,
  );
}

export function renderReport(
  start: string,
  _end: string,
  guests: ReportGuest[],
) {
  const subject = guests.length
    ? `Érkező vendégek – napi összesítő (${start})`
    : `Nincs érkező vendég (${start})`;
  const formatDate = (value: Date | null) =>
    value
      ? new Intl.DateTimeFormat('hu-HU', {
          timeZone: REPORT_TIME_ZONE,
          dateStyle: 'short',
          timeStyle: 'short',
        }).format(value)
      : '—';
  const headings = [
    'Név',
    'Cég',
    'Belépési terület',
    'Érkezés',
    'Várható távozás',
    'Látogatási cél',
    'Fogadó személy',
    'Fogadó osztály',
  ];
  const rows = guests.map((guest) => [
    `${guest.lastName} ${guest.firstName}`,
    guest.companyName,
    [guest.requiresPlantAccess ? 'Gyártási terület' : '', guest.requiresVisitorCorridor ? 'Látogatói folyosó' : ''].filter(Boolean).join(', ') || 'Nincs gyártási vagy folyosóbelépés',
    formatDate(guest.arrivalAt),
    formatDate(guest.departureAt),
    guest.visitPurpose.nameHu,
    guest.hostPersonName ?? '—',
    guest.hostDepartment.nameHu,
  ]);
  const introduction = `${start}: ${guests.length} érkező vendég. A lista a gyártási területi vagy látogatói folyosós belépést igénylő, még be nem léptetett vendégeket tartalmazza, érkezési dátumtól függetlenül. Az időpontok magyar idő szerint szerepelnek.`;
  const empty = 'Jelenleg nincs gyártási területi vagy látogatói folyosós belépést igénylő érkező vendég.';
  return {
    subject,
    text: `${introduction}\n\n${rows.length ? [headings, ...rows].map((row) => row.join(' | ')).join('\n') : empty}`,
    html: `<html lang="hu"><body><h1>${escapeHtml(subject)}</h1><p>${escapeHtml(introduction)}</p>${rows.length ? `<table style="border-collapse:collapse"><thead><tr>${headings.map((value) => `<th style="border:1px solid #ccc;padding:8px;text-align:left">${escapeHtml(value)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((value) => `<td style="border:1px solid #ccc;padding:8px">${escapeHtml(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : `<p>${empty}</p>`}</body></html>`,
  };
}
