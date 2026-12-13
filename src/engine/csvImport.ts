import type { Classroom, Course, ScheduleItem, Student, Computer } from '../types/domain';

export const SAMPLE_SCHEDULE_CSV = `day;startTime;endTime;classroom;course;studentLogin;hostname
today;13:00;14:30;Аудитория 1;Python;d.petrov;AUD1-PC05
today;19:45;21:15;Аудитория 1;Веб-дизайн;m.sokolova;AUD1-PC05
tomorrow;10:00;11:30;Аудитория 2;Frontend & JS;n.novikov;AUD2-PC03
tomorrow;14:00;15:30;Аудитория 4;3D & GameDev;r.alekseev;AUD4-PC06`;

export interface CsvParseResult {
  items: ScheduleItem[];
  errors: string[];
}

export function parseScheduleCsv(
  rawText: string,
  refs: {
    classrooms: Classroom[];
    courses: Course[];
    students: Student[];
    computers: Computer[];
  }
): CsvParseResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      items: [],
      errors: ['CSV-файл должен содержать заголовок и хотя бы одну строку расписания.'],
    };
  }

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const items: ScheduleItem[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(delimiter).map((c) => c.trim());
    if (cols.length < 7) {
      errors.push(`Строка ${i + 1}: недостаточно столбцов (ожидается 7).`);
      continue;
    }

    const [dayRaw, startTime, endTime, classroomRaw, courseRaw, studentLogin, hostname] = cols;
    const day = dayRaw.toLowerCase().includes('завтра') || dayRaw.toLowerCase() === 'tomorrow' ? 'tomorrow' : 'today';

    const classroom = refs.classrooms.find(
      (c) =>
        c.name.toLowerCase() === classroomRaw.toLowerCase() ||
        c.id.toLowerCase() === classroomRaw.toLowerCase() ||
        String(c.number) === classroomRaw
    );
    if (!classroom) {
      errors.push(`Строка ${i + 1}: не найдена аудитория "${classroomRaw}".`);
      continue;
    }

    const course = refs.courses.find(
      (c) =>
        c.name.toLowerCase() === courseRaw.toLowerCase() ||
        c.adSecurityGroup.toLowerCase() === courseRaw.toLowerCase()
    );
    if (!course) {
      errors.push(`Строка ${i + 1}: не найден курс "${courseRaw}".`);
      continue;
    }

    const student = refs.students.find(
      (s) =>
        s.samAccountName.toLowerCase() === studentLogin.toLowerCase() ||
        s.fullName.toLowerCase() === studentLogin.toLowerCase()
    );
    if (!student) {
      errors.push(`Строка ${i + 1}: не найден ученик "${studentLogin}".`);
      continue;
    }

    const computer = refs.computers.find(
      (pc) => pc.hostname.toLowerCase() === hostname.toLowerCase()
    );
    if (!computer) {
      errors.push(`Строка ${i + 1}: не найден ПК "${hostname}".`);
      continue;
    }
    if (computer.classroomId !== classroom.id) {
      errors.push(
        `Строка ${i + 1}: ПК "${hostname}" не принадлежит аудитории "${classroom.name}".`
      );
      continue;
    }

    items.push({
      id: `sch-csv-${Date.now()}-${i}`,
      day,
      startTime,
      endTime,
      classroomId: classroom.id,
      courseId: course.id,
      studentId: student.id,
      computerId: computer.id,
    });
  }

  return { items, errors };
}
