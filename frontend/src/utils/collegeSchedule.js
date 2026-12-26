/**
 * Standardized College Daily Bell Schedule: 9:30 AM - 4:45 PM
 * Morning (4 Periods): P1, P2 -> 15 min Morning Break -> P3, P4 -> ends 1:00 PM
 * Lunch Break: 01:00 PM - 01:45 PM (45 min)
 * Evening (3 Periods): P5, P6 -> 15 min Evening Break -> P7 -> ends 4:45 PM
 */

export const COLLEGE_HOURS = '9:30 AM - 4:45 PM';

export const COLLEGE_BREAKS = [
  {
    id: 'morning_break',
    label: 'Morning Break',
    duration: '15 min',
    startTime: '11:10 AM',
    endTime: '11:25 AM',
    timeSlot: '11:10 AM - 11:25 AM',
    compactTime: '11:10 - 11:25',
    afterPeriod: 2,
  },
  {
    id: 'lunch_break',
    label: 'Lunch Break',
    duration: '45 min',
    startTime: '01:00 PM',
    endTime: '01:45 PM',
    timeSlot: '01:00 PM - 01:45 PM',
    compactTime: '01:00 - 01:45',
    afterPeriod: 4,
  },
  {
    id: 'evening_break',
    label: 'Evening Break',
    duration: '15 min',
    startTime: '03:35 PM',
    endTime: '03:50 PM',
    timeSlot: '03:35 PM - 03:50 PM',
    compactTime: '03:35 - 03:50',
    afterPeriod: 6,
  },
];

export const COLLEGE_PERIODS = [
  {
    periodNumber: 1,
    session: 'Morning',
    label: 'Period 1',
    shortLabel: 'P1',
    startTime: '09:30 AM',
    endTime: '10:20 AM',
    timeSlot: '09:30 AM - 10:20 AM',
    compactTime: '09:30 - 10:20',
  },
  {
    periodNumber: 2,
    session: 'Morning',
    label: 'Period 2',
    shortLabel: 'P2',
    startTime: '10:20 AM',
    endTime: '11:10 AM',
    timeSlot: '10:20 AM - 11:10 AM',
    compactTime: '10:20 - 11:10',
  },
  {
    periodNumber: 3,
    session: 'Morning',
    label: 'Period 3',
    shortLabel: 'P3',
    startTime: '11:25 AM',
    endTime: '12:15 PM',
    timeSlot: '11:25 AM - 12:15 PM',
    compactTime: '11:25 - 12:15',
  },
  {
    periodNumber: 4,
    session: 'Morning',
    label: 'Period 4',
    shortLabel: 'P4',
    startTime: '12:15 PM',
    endTime: '01:00 PM',
    timeSlot: '12:15 PM - 01:00 PM',
    compactTime: '12:15 - 01:00',
  },
  {
    periodNumber: 5,
    session: 'Evening',
    label: 'Period 5',
    shortLabel: 'P5',
    startTime: '01:45 PM',
    endTime: '02:40 PM',
    timeSlot: '01:45 PM - 02:40 PM',
    compactTime: '01:45 - 02:40',
  },
  {
    periodNumber: 6,
    session: 'Evening',
    label: 'Period 6',
    shortLabel: 'P6',
    startTime: '02:40 PM',
    endTime: '03:35 PM',
    timeSlot: '02:40 PM - 03:35 PM',
    compactTime: '02:40 - 03:35',
  },
  {
    periodNumber: 7,
    session: 'Evening',
    label: 'Period 7',
    shortLabel: 'P7',
    startTime: '03:50 PM',
    endTime: '04:45 PM',
    timeSlot: '03:50 PM - 04:45 PM',
    compactTime: '03:50 - 04:45',
  },
];

export const DEFAULT_TIMES_BY_PERIOD = COLLEGE_PERIODS.reduce((acc, p) => {
  acc[p.periodNumber] = { startTime: p.startTime, endTime: p.endTime };
  return acc;
}, {});

export const getPeriodMeta = (periodNumber) => {
  const num = Number(periodNumber) || 1;
  return COLLEGE_PERIODS.find((p) => p.periodNumber === num) || COLLEGE_PERIODS[0];
};
