import type {
  AttendanceRecord,
  Course,
  GradeRecord,
  HomeworkAssignment,
  HomeworkSubmission,
  Student,
  StudentAchievement,
} from '../types/domain';

export const MERCH_CATALOG: Array<{
  id: string;
  title: string;
  description: string;
  costXp: number;
  badge: string;
}> = [
  {
    id: 'merch-hoodie',
    title: 'Худи IT TOP',
    description: 'Фирменное худи с вышитым логотипом академии (размеры XS–XL)',
    costXp: 350,
    badge: 'Хит',
  },
  {
    id: 'merch-mug',
    title: 'Термокружка TOP',
    description: 'Стальная термокружка 450 мл с гравировкой IT TOP College',
    costXp: 220,
    badge: 'Популярное',
  },
  {
    id: 'merch-stickers',
    title: 'Набор стикеров IT TOP',
    description: 'Виниловый стикерпак для ноутбука: мемы про код и логотипы',
    costXp: 120,
    badge: 'Быстрый приз',
  },
  {
    id: 'merch-mentor',
    title: '1-на-1 консультация с ментором',
    description: 'Индивидуальный разбор резюме или пет-проекта с преподавателем',
    costXp: 180,
    badge: 'Карьера',
  },
];

const SAMPLE_TOPICS_BY_COURSE: Record<string, string[]> = {
  'course-python': [
    'Основы синтаксиса и типы данных',
    'Функции, замыкания и декораторы',
    'ООП и проектирование классов',
    'Работа с API и FastAPI',
    'Асинхронность и базы данных',
  ],
  'course-webdesign': [
    'Композиция и сетки в Figma',
    'Типографика и цветовые системы',
    'UI-киты и Auto Layout',
    'Адаптивный дизайн лендинга',
    'Интерактивный прототип проекта',
  ],
  'course-frontend': [
    'Семантический HTML5 и Flexbox/Grid',
    'JavaScript ES6+ и DOM API',
    'Асинхронные запросы Fetch / REST',
    'React компоненты и хуки состояния',
    'TypeScript и сборка приложения',
  ],
  'course-3d': [
    'Полигональное моделирование в Blender',
    'Модификаторы и скульптуринг',
    'UV-развёртка и PBR-материалы',
    'Освещение и рендеринг сцены',
    'Экспорт ассетов в Unreal Engine',
  ],
  'course-basics': [
    'Алгоритмы и логика в Scratch',
    'Логические блоки и циклы',
    'Устройство ПК и безопасность',
    'Первая мини-игра в редакторе',
  ],
  'course-robotics': [
    'Основы электроники и макетная плата',
    'Программирование Arduino C++',
    'Датчики расстояния и сервоприводы',
    'Сборка автономного робота',
  ],
};

const TEACHER_COMMENTS = [
  'Отличная самостоятельная работа, чистая структура.',
  'Хороший результат, стоит обратить внимание на граничные случаи.',
  'Уверенное владение материалом, задание сдано вовремя.',
  'Замечания по оформлению устранены, проект принят.',
  'Высокая активность на практическом занятии.',
];

const ACHIEVEMENT_TEMPLATES: Array<{
  title: string;
  description: string;
  icon: StudentAchievement['icon'];
  points: number;
}> = [
  {
    title: 'Быстрый старт',
    description: 'Успешно выполнены первые 3 практические работы модуля без доработок',
    icon: 'flame',
    points: 120,
  },
  {
    title: 'Дисциплина 100%',
    description: 'Серия из 5 подряд занятий без пропусков и опозданий',
    icon: 'star',
    points: 150,
  },
  {
    title: 'Лучшее решение в группе',
    description: 'Преподаватель отметил проект как эталонный на разборе кода',
    icon: 'trophy',
    points: 200,
  },
  {
    title: 'Командный игрок',
    description: 'Активная помощь одногруппникам на лабораторном практикуме',
    icon: 'award',
    points: 100,
  },
];

function formatOffsetDate(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 86400000);
  return d.toISOString().slice(0, 10);
}

export function buildInitialAcademicData(
  students: Student[],
  courses: Course[]
): {
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  achievements: StudentAchievement[];
  assignments: HomeworkAssignment[];
  submissions: HomeworkSubmission[];
} {
  const grades: GradeRecord[] = [];
  const attendance: AttendanceRecord[] = [];
  const achievements: StudentAchievement[] = [];
  const assignments: HomeworkAssignment[] = [];
  const submissions: HomeworkSubmission[] = [];

  courses.forEach((course, cIdx) => {
    const topics = SAMPLE_TOPICS_BY_COURSE[course.id] ?? ['Практический модуль №1', 'Итоговый проект'];
    assignments.push(
      {
        id: `hw-${course.id}-1`,
        courseId: course.id,
        title: `Практика: ${topics[0] ?? 'Модуль 1'}`,
        description: `Реализуйте учебный проект по теме «${topics[0] ?? course.name}» и приложите ссылку на репозиторий или макет.`,
        dueDate: formatOffsetDate(-4 - cIdx),
        teacherName: course.teacherName,
        materialUrl: 'https://github.com/it-top-academy/starter-templates',
      },
      {
        id: `hw-${course.id}-2`,
        courseId: course.id,
        title: `Проект: ${topics[1] ?? 'Модуль 2'}`,
        description: `Подготовьте итоговую работу по разделу «${topics[1] ?? course.name}» с краткой документацией README.`,
        dueDate: formatOffsetDate(-10 - cIdx),
        teacherName: course.teacherName,
        materialUrl: 'https://github.com/it-top-academy/guidelines',
      }
    );
  });

  students.forEach((student, sIdx) => {
    const primaryCourseId = student.courseIds[0] ?? courses[0]?.id ?? 'course-python';
    const course = courses.find((c) => c.id === primaryCourseId) ?? courses[0];
    const topics =
      SAMPLE_TOPICS_BY_COURSE[primaryCourseId] ??
      course?.modules?.map((m) => m.title) ?? [
        'Вводное занятие',
        'Практическая работа №1',
        'Практическая работа №2',
        'Защита мини-проекта',
      ];

    // 5 оценок по 12-балльной шкале IT TOP
    for (let i = 0; i < 5; i++) {
      const topic = topics[i % topics.length];
      const baseScore = 8 + ((sIdx + i * 2) % 5);
      grades.push({
        id: `grd-${student.id}-${i + 1}`,
        studentId: student.id,
        courseId: primaryCourseId,
        date: formatOffsetDate((4 - i) * 5 + (sIdx % 3)),
        topic,
        score: Math.min(12, baseScore),
        maxScore: 12,
        teacherName: course?.teacherName ?? 'Преподаватель IT TOP',
        comment: TEACHER_COMMENTS[(sIdx + i) % TEACHER_COMMENTS.length],
      });
    }

    // 6 записей посещаемости за последние занятия
    for (let i = 0; i < 6; i++) {
      const mod = (sIdx + i * 3) % 10;
      const status: AttendanceRecord['status'] =
        mod === 0 ? 'absent' : mod === 1 ? 'late' : 'present';
      attendance.push({
        id: `att-${student.id}-${i + 1}`,
        studentId: student.id,
        courseId: primaryCourseId,
        date: formatOffsetDate((5 - i) * 3),
        status,
      });
    }

    // 2-3 достижения на ученика
    const achCount = sIdx % 2 === 0 ? 3 : 2;
    for (let i = 0; i < achCount; i++) {
      const tpl = ACHIEVEMENT_TEMPLATES[(sIdx + i) % ACHIEVEMENT_TEMPLATES.length];
      achievements.push({
        id: `ach-${student.id}-${i + 1}`,
        studentId: student.id,
        title: tpl.title,
        description: tpl.description,
        date: formatOffsetDate(18 - i * 6),
        icon: tpl.icon,
        points: tpl.points,
      });
    }

    // Сдачи ДЗ для первых 18 учеников (чтобы в обоих кабинетах сразу были живые данные)
    if (sIdx < 18) {
      const courseAssigns = assignments.filter((a) => a.courseId === primaryCourseId);
      if (courseAssigns[0]) {
        const stMode = sIdx % 3;
        submissions.push({
          id: `sub-${student.id}-1`,
          assignmentId: courseAssigns[0].id,
          studentId: student.id,
          repoUrl: `https://github.com/${student.samAccountName}/ittop-lab-1`,
          submittedAt: formatOffsetDate(2),
          status: stMode === 0 ? 'approved' : stMode === 1 ? 'pending' : 'revision',
          score: stMode === 0 ? 11 : undefined,
          teacherComment:
            stMode === 0
              ? 'Отличное решение, код чистый!'
              : stMode === 2
              ? 'Добавьте обработку пустых значений в форме.'
              : undefined,
        });
      }
    }
  });

  return { grades, attendance, achievements, assignments, submissions };
}
