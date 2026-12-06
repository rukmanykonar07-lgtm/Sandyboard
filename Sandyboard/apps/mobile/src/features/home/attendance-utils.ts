import type { DayStatus, HomeSession } from './home-types';

export type AttendanceCounts = {
  present: number;
  absent: number;
  late: number;
  excused: number;
  notRecorded: number;
  upcoming: number;
};

export function countAttendance(sessions: HomeSession[]): AttendanceCounts {
  return sessions.reduce<AttendanceCounts>(
    (counts, session) => {
      if (session.status === 'present') counts.present += 1;
      if (session.status === 'absent') counts.absent += 1;
      if (session.status === 'late') counts.late += 1;
      if (session.status === 'excused') counts.excused += 1;
      if (session.status === 'not-recorded') counts.notRecorded += 1;
      if (session.status === 'upcoming') counts.upcoming += 1;
      return counts;
    },
    { present: 0, absent: 0, late: 0, excused: 0, notRecorded: 0, upcoming: 0 },
  );
}

export function statusForDay(sessions: HomeSession[]): DayStatus | 'mixed' | 'none' {
  if (sessions.length === 0) return 'none';
  const statuses = sessions.map((session) => session.status);
  const unique = [...new Set(statuses)];
  if (unique.length === 1) return unique[0];
  if (unique.every((status) => status === 'no-class')) return 'no-class';
  return 'mixed';
}

export function statusLabel(status: DayStatus | 'mixed' | 'none') {
  const labels: Record<DayStatus | 'mixed' | 'none', string> = {
    present: 'Present',
    absent: 'Absent',
    late: 'Arrived late',
    excused: 'Excused',
    upcoming: 'Scheduled',
    'not-recorded': 'Not recorded yet',
    'no-class': 'Class cancelled',
    mixed: 'More than one class status',
    none: 'No class scheduled',
  };
  return labels[status];
}
