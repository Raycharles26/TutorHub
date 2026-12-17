
import { hasConflict } from '../src/schedule';

describe('TutorHub Schedule Conflict Tests', () => {
  const monday = {
    day: 'Mon',
    start_time: '15:00',
    end_time: '16:30',
  };

  test('1. Detects overlapping schedules', () => {
    expect(
      hasConflict(monday, {
        day: 'Mon',
        start_time: '15:30',
        end_time: '17:00',
      })
    ).toBe(true);
  });

  test('2. Allows schedules on different days', () => {
    expect(
      hasConflict(monday, {
        day: 'Tue',
        start_time: '15:00',
        end_time: '16:30',
      })
    ).toBe(false);
  });

  test('3. Allows schedules that touch at the end time', () => {
    expect(
      hasConflict(monday, {
        day: 'Mon',
        start_time: '16:30',
        end_time: '18:00',
      })
    ).toBe(false);
  });

  test('4. Allows schedules that touch at the start time', () => {
    expect(
      hasConflict(monday, {
        day: 'Mon',
        start_time: '13:00',
        end_time: '15:00',
      })
    ).toBe(false);
  });

  test('5. Detects a schedule inside another schedule', () => {
    expect(
      hasConflict(monday, {
        day: 'Mon',
        start_time: '15:30',
        end_time: '16:00',
      })
    ).toBe(true);
  });

  test('6. Detects a schedule that covers another schedule', () => {
    expect(
      hasConflict(monday, {
        day: 'Mon',
        start_time: '14:00',
        end_time: '17:00',
      })
    ).toBe(true);
  });

  test('7. Rejects invalid time format', () => {
    expect(
      hasConflict(monday, {
        day: 'Mon',
        start_time: 'invalid',
        end_time: '17:00',
      })
    ).toBe(false);
  });

  test('8. Rejects invalid time ranges', () => {
    expect(
      hasConflict(monday, {
        day: 'Mon',
        start_time: '17:00',
        end_time: '15:00',
      })
    ).toBe(false);
  });
});

