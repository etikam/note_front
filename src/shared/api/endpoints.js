export const API_PREFIX = '/api/v1'

export const endpoints = {
  access: {
    catalog: `${API_PREFIX}/access/catalog/`,
    roles: `${API_PREFIX}/access/roles/`,
    role: (id) => `${API_PREFIX}/access/roles/${id}/`,
    assignments: `${API_PREFIX}/access/assignments/`,
    assignment: (id) => `${API_PREFIX}/access/assignments/${id}/`,
    revoke: (id) => `${API_PREFIX}/access/assignments/${id}/revoke/`,
    candidates: `${API_PREFIX}/access/candidates/`,
    me: `${API_PREFIX}/access/me/`,
  },
  auth: {
    studentActivationLookup: `${API_PREFIX}/auth/activation/student/lookup/`,
    studentActivationRequestOtp: `${API_PREFIX}/auth/activation/student/request-otp/`,
    studentActivationActivate: `${API_PREFIX}/auth/activation/student/activate/`,
    teacherActivationLookup: `${API_PREFIX}/auth/activation/teacher/lookup/`,
    teacherActivationRequestOtp: `${API_PREFIX}/auth/activation/teacher/request-otp/`,
    teacherActivationActivate: `${API_PREFIX}/auth/activation/teacher/activate/`,
    login: `${API_PREFIX}/auth/login/`,
    logout: `${API_PREFIX}/auth/logout/`,
    refresh: `${API_PREFIX}/auth/refresh/`,
    me: `${API_PREFIX}/auth/me/`,
    mePreferences: `${API_PREFIX}/auth/me/preferences/`,
    mePhoto: `${API_PREFIX}/auth/me/photo/`,
    mePassword: `${API_PREFIX}/auth/me/password/`,
    adminPasswordReset: `${API_PREFIX}/auth/password/admin-reset/`,
    adminSendCredentials: `${API_PREFIX}/auth/password/send-credentials/`,
  },
  academics: {
    academicYears: `${API_PREFIX}/academics/academic-years/`,
    academicYearDetail: (id) => `${API_PREFIX}/academics/academic-years/${id}/`,
    academicYearSemesterBlockActivate: (id) =>
      `${API_PREFIX}/academics/academic-years/${id}/semester-block/activate/`,
    academicYearSemesterBlockDeactivate: (id) =>
      `${API_PREFIX}/academics/academic-years/${id}/semester-block/deactivate/`,
    departments: `${API_PREFIX}/academics/departments/`,
    programs: `${API_PREFIX}/academics/programs/`,
    programDetail: (id) => `${API_PREFIX}/academics/programs/${id}/`,
    faculties: `${API_PREFIX}/academics/faculties/`,
    departmentCreate: `${API_PREFIX}/academics/departments/manage/`,
    departmentDetail: (id) => `${API_PREFIX}/academics/departments/${id}/`,
    structure: `${API_PREFIX}/academics/structure/`,
    search: `${API_PREFIX}/academics/search/`,
    levels: `${API_PREFIX}/academics/levels/`,
    levelGradesReport: (levelId) => `${API_PREFIX}/academics/levels/${levelId}/grades-report/`,
    levelsManage: `${API_PREFIX}/academics/levels/manage/`,
    levelsManageDetail: (id) => `${API_PREFIX}/academics/levels/manage/${id}/`,
    cohorts: `${API_PREFIX}/academics/cohorts/`,
    cohortGradesReport: (cohortId) => `${API_PREFIX}/academics/cohorts/${cohortId}/grades-report/`,
    modules: `${API_PREFIX}/academics/modules/`,
    moduleDetail: (id) => `${API_PREFIX}/academics/modules/${id}/`,
    teachingUnits: `${API_PREFIX}/academics/teaching-units/`,
    teachingUnitDetail: (id) => `${API_PREFIX}/academics/teaching-units/${id}/`,
    teachingUnitCourseOfferings: (id) => `${API_PREFIX}/academics/teaching-units/${id}/course-offerings/`,
    courses: `${API_PREFIX}/academics/courses/`,
    courseDetail: (id) => `${API_PREFIX}/academics/courses/${id}/`,
    gradeSheet: (id) => `${API_PREFIX}/academics/courses/${id}/grade-sheet/`,
    gradeSheetAction: (id, action) => `${API_PREFIX}/academics/courses/${id}/grade-sheet/${action}/`,
    courseEnrollments: (id) => `${API_PREFIX}/academics/courses/${id}/enrollments/`,
    courseEnrollmentDetail: (courseId, enrollmentId) =>
      `${API_PREFIX}/academics/courses/${courseId}/enrollments/${enrollmentId}/`,
    courseGrades: (id) => `${API_PREFIX}/academics/courses/${id}/grades/`,
    courseGradeImportTemplate: (id) => `${API_PREFIX}/academics/courses/${id}/grades/import-template/`,
    courseGradeImport: (id) => `${API_PREFIX}/academics/courses/${id}/grades/import/`,
    courseGradeImportCommit: (id) => `${API_PREFIX}/academics/courses/${id}/grades/import/commit/`,
    courseAdminGradeImport: (id) => `${API_PREFIX}/academics/courses/${id}/grades/admin-import/`,
    courseAdminGradeImportCommit: (id) =>
      `${API_PREFIX}/academics/courses/${id}/grades/admin-import/commit/`,
    courseGradeImportResolve: (courseId, batchPublicId) =>
      `${API_PREFIX}/academics/courses/${courseId}/grades/import/${batchPublicId}/resolve/`,
    courseGradeExport: (id) => `${API_PREFIX}/academics/courses/${id}/grades-export/`,
    courseStudentGrade: (courseId, studentId) =>
      `${API_PREFIX}/academics/courses/${courseId}/grades/students/${studentId}/`,
    courseArchives: (id) => `${API_PREFIX}/academics/courses/${id}/archives/`,
    courseArchiveDetail: (courseId, archiveId) =>
      `${API_PREFIX}/academics/courses/${courseId}/archives/${archiveId}/`,
    courseAssignments: `${API_PREFIX}/academics/course-assignments/`,
    courseAssignmentUnassign: (courseId) => `${API_PREFIX}/academics/course-assignments/${courseId}/`,
    courseAssignmentModules: `${API_PREFIX}/academics/course-assignment-modules/`,
    courseAssignmentCandidates: `${API_PREFIX}/academics/course-assignment-candidates/`,
    courseAssignmentTeachers: `${API_PREFIX}/academics/course-assignment-teachers/`,
    courseAssignmentTeacherPreview: (id) => `${API_PREFIX}/academics/course-assignment-teachers/${id}/preview/`,
  },
  enrollment: {
    list: `${API_PREFIX}/enrollment/`,
  },
  grades: {
    list: `${API_PREFIX}/grades/`,
    circuit: `${API_PREFIX}/grades/circuit/`,
    reviewQueue: `${API_PREFIX}/grades/review-queue/`,
  },
  reporting: {
    statistics: `${API_PREFIX}/reporting/statistics/`,
    homeDashboard: `${API_PREFIX}/reporting/dashboard/home/`,
    teacherDashboardOverview: `${API_PREFIX}/reporting/dashboard/overview/`,
    teacherDashboardStatistics: `${API_PREFIX}/reporting/dashboard/statistics/`,
    teacherDashboardReport: `${API_PREFIX}/reporting/dashboard/report/`,
  },
  students: {
    list: `${API_PREFIX}/students/`,
    detail: (id) => `${API_PREFIX}/students/${id}/`,
    stats: `${API_PREFIX}/students/stats/`,
    export: `${API_PREFIX}/students/export/`,
    bulkEnroll: `${API_PREFIX}/students/bulk-enroll/`,
    import: `${API_PREFIX}/students/import/`,
    importTemplate: `${API_PREFIX}/students/import/template/`,
    me: `${API_PREFIX}/students/me/`,
    meCourses: `${API_PREFIX}/students/me/courses/`,
    meGrades: `${API_PREFIX}/students/me/grades/`,
    meStats: `${API_PREFIX}/students/me/stats/`,
    meEnrollments: `${API_PREFIX}/students/me/enrollments/`,
    meEnrollmentCandidates: `${API_PREFIX}/students/me/enrollment-candidates/`,
    meCohort: `${API_PREFIX}/students/me/cohort/`,
    profile: `${API_PREFIX}/students/profile/`,
    onboardingComplete: `${API_PREFIX}/students/profile/onboarding/complete/`,
  },
  teachers: {
    list: `${API_PREFIX}/teachers/`,
    stats: `${API_PREFIX}/teachers/stats/`,
    grades: `${API_PREFIX}/teachers/grades/`,
    detail: (id) => `${API_PREFIX}/teachers/${id}/`,
    photo: (id) => `${API_PREFIX}/teachers/${id}/photo/`,
    credentials: (id) => `${API_PREFIX}/teachers/${id}/credentials/`,
    import: `${API_PREFIX}/teachers/import/`,
    importTemplate: `${API_PREFIX}/teachers/import/template/`,
    courses: (id) => `${API_PREFIX}/teachers/${id}/courses/`,
    courseAssign: (teacherId, courseId) => `${API_PREFIX}/teachers/${teacherId}/courses/${courseId}/`,
  },
  public: {
    landing: `${API_PREFIX}/public/landing/`,
  },
}

export function isAuthPath(url) {
  if (!url || typeof url !== 'string') return false

  const normalized = url.startsWith('http')
    ? new URL(url).pathname
    : url

  return normalized.startsWith(`${API_PREFIX}/auth/`)
}
