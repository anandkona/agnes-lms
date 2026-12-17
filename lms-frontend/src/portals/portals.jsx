/* Menus and routes for the five portals. Each item maps to a module page.
   `cap` hides an item when the role has no access to that capability in the RBAC matrix. */
import React, { lazy } from 'react';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ApartmentIcon from '@mui/icons-material/Apartment';
import AddBusinessIcon from '@mui/icons-material/AddBusiness';
import CardMembershipIcon from '@mui/icons-material/CardMembership';
import TuneIcon from '@mui/icons-material/Tune';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SettingsIcon from '@mui/icons-material/Settings';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import InsightsIcon from '@mui/icons-material/Insights';
import GroupsIcon from '@mui/icons-material/Groups';
import SchoolIcon from '@mui/icons-material/School';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooks';
import QuizIcon from '@mui/icons-material/Quiz';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import AssignmentIcon from '@mui/icons-material/Assignment';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import VerifiedIcon from '@mui/icons-material/Verified';
import AssessmentIcon from '@mui/icons-material/Assessment';
import CampaignIcon from '@mui/icons-material/Campaign';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
const InterviewPrep = lazy(() => import('../modules/outcomes/InterviewPrep'));
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';

import { LayoutDashboard, BookOpenCheck, GraduationCap, TrendingUp, Briefcase, Sparkles, MessagesSquare, BadgeCheck, Building2, CreditCard, BarChart3, ShieldCheck, Settings2, Users, ClipboardList, Megaphone, Cog, LifeBuoy } from 'lucide-react';
const SuperDashboard = lazy(() => import('../modules/superadmin/SuperDashboard'));
const Colleges = lazy(() => import('../modules/superadmin/Colleges'));
const Renewals = lazy(() => import('../modules/superadmin/Renewals'));
const Onboarding = lazy(() => import('../modules/superadmin/Onboarding'));
const CollegeSubscription = lazy(() => import('../modules/college/Subscription'));
const RbacMatrix = lazy(() => import('../modules/superadmin/Platform').then((m) => ({ default: m.RbacMatrix })));
const AuditLogs = lazy(() => import('../modules/superadmin/Platform').then((m) => ({ default: m.AuditLogs })));
const PlatformSettings = lazy(() => import('../modules/superadmin/Platform').then((m) => ({ default: m.PlatformSettings })));
const AdminDashboard = lazy(() => import('../modules/college/AdminDashboard'));
const FacultyDashboard = lazy(() => import('../modules/college/FacultyDashboard'));
const People = lazy(() => import('../modules/college/People'));
const Academics = lazy(() => import('../modules/college/Academics'));
const Institution = lazy(() => import('../modules/college/Institution'));
const Announcements = lazy(() => import('../modules/college/Communication').then((m) => ({ default: m.Announcements })));
const Notifications = lazy(() => import('../modules/college/Communication').then((m) => ({ default: m.Notifications })));
const Courses = lazy(() => import('../modules/learning/Courses'));
const CourseDetail = lazy(() => import('../modules/learning/CourseDetail'));
const CrtTracks = lazy(() => import('../modules/learning/Crt').then((m) => ({ default: m.CrtTracks })));
const CrtTraining = lazy(() => import('../modules/learning/Crt').then((m) => ({ default: m.CrtTraining })));
const Schedule = lazy(() => import('../modules/schedule/Schedule'));
const AttendanceStaff = lazy(() => import('../modules/schedule/Attendance').then((m) => ({ default: m.AttendanceStaff })));
const AttendanceStudent = lazy(() => import('../modules/schedule/Attendance').then((m) => ({ default: m.AttendanceStudent })));
const QuestionBank = lazy(() => import('../modules/assess/QuestionBank'));
const Assessments = lazy(() => import('../modules/assess/Assessments'));
const AssessmentBuilder = lazy(() => import('../modules/assess/Assessments').then((m) => ({ default: m.AssessmentBuilder })));
const ExamCenter = lazy(() => import('../modules/assess/Exams').then((m) => ({ default: m.ExamCenter })));
const ExamRunner = lazy(() => import('../modules/assess/Exams').then((m) => ({ default: m.ExamRunner })));
const Evaluation = lazy(() => import('../modules/assess/Evaluation').then((m) => ({ default: m.Evaluation })));
const StudentResults = lazy(() => import('../modules/assess/Evaluation').then((m) => ({ default: m.StudentResults })));
const AssignmentsStaff = lazy(() => import('../modules/assess/Assignments').then((m) => ({ default: m.AssignmentsStaff })));
const AssignmentsStudent = lazy(() => import('../modules/assess/Assignments').then((m) => ({ default: m.AssignmentsStudent })));
const ReadinessStaff = lazy(() => import('../modules/outcomes/Readiness').then((m) => ({ default: m.ReadinessStaff })));
const ReadinessStudent = lazy(() => import('../modules/outcomes/Readiness').then((m) => ({ default: m.ReadinessStudent })));
const CertificatesStaff = lazy(() => import('../modules/outcomes/Certificates').then((m) => ({ default: m.CertificatesStaff })));
const MyCertificates = lazy(() => import('../modules/outcomes/Certificates').then((m) => ({ default: m.MyCertificates })));
const VerifyCertificate = lazy(() => import('../modules/outcomes/Certificates').then((m) => ({ default: m.VerifyCertificate })));
const AiAssistant = lazy(() => import('../modules/outcomes/Reports').then((m) => ({ default: m.AiAssistant })));
const Reports = lazy(() => import('../modules/outcomes/Reports').then((m) => ({ default: m.Reports })));
const Support = lazy(() => import('../modules/superadmin/Support'));
import SupportAgentIcon from '@mui/icons-material/SupportAgent';

const StudentDashboard = lazy(() => import('../modules/college/StudentDashboard'));
const Analytics = lazy(() => import('../pages/Analytics'));
const Messages = lazy(() => import('../pages/Messages'));
const MyProfile = lazy(() => import('../modules/college/MyProfile'));

const i = (C) => <C fontSize="small" />;

/* pages shared by several portals */
const common = (base) => [
  { label: 'Notifications', path: 'notifications', icon: i(NotificationsNoneIcon), page: () => <Notifications />, hidden: true },
  ...(base === '' ? [] : [{ label: 'My Profile', path: 'profile', icon: i(PersonOutlineIcon), page: () => <MyProfile />, hidden: true }]),
  { label: 'Verify certificate', path: 'verify', icon: i(VerifiedIcon), page: () => <VerifyCertificate />, children: ['verify/:number'], hidden: base === '/super' },
];

export const PORTALS = {
  super_admin: {
    base: '/super', title: 'Agnes CRT Training & LMS Platform', subtitle: 'Super Admin',
    items: [
      { label: 'Dashboard', path: '', icon: i(DashboardIcon), page: () => <SuperDashboard /> },
      { label: 'College Management', path: 'colleges', icon: i(ApartmentIcon), page: () => <Colleges /> },
      { label: 'Onboarding', path: 'onboarding', icon: i(AddBusinessIcon), page: () => <Onboarding /> },
      { label: 'Renewals', path: 'renewals', icon: i(CardMembershipIcon), page: () => <Renewals /> },
      { label: 'Global Analytics', path: 'analytics', icon: i(InsightsIcon), page: () => <Reports /> },
      { label: 'Roles & Permissions', path: 'rbac', icon: i(AdminPanelSettingsIcon), page: () => <RbacMatrix /> },
      { label: 'Audit Logs', path: 'audit', icon: i(ReceiptLongIcon), page: () => <AuditLogs /> },
      { label: 'Support & Announcements', path: 'support', icon: i(SupportAgentIcon), page: () => <Support /> },
      { label: 'Platform Settings', path: 'settings', icon: i(SettingsIcon), page: () => <PlatformSettings /> },
      ...common('/super'),
    ],
  },
  college_admin: {
    base: '/admin', title: 'Agnes CRT & LMS', subtitle: 'College Admin',
    items: [
      { label: 'Dashboard', path: '', icon: i(DashboardIcon), page: () => <AdminDashboard /> },
      { label: 'Students', path: 'students', icon: i(GroupsIcon), page: () => <People type="student" /> },
      { label: 'Faculty', path: 'faculty', icon: i(SchoolIcon), page: () => <People type="faculty" /> },
      { label: 'Academic Structure', path: 'academics', icon: i(AccountTreeIcon), page: () => <Academics /> },
      { label: 'Courses', path: 'courses', icon: i(MenuBookIcon), page: () => <Courses />, children: ['courses/:id'] },
      { label: 'CRT Tracks', path: 'crt', icon: i(RocketLaunchIcon), page: () => <CrtTracks /> },
      { label: 'Schedule', path: 'schedule', icon: i(CalendarMonthIcon), page: () => <Schedule /> },
      { label: 'Attendance', path: 'attendance', icon: i(EventAvailableIcon), page: () => <AttendanceStaff /> },
      { label: 'Question Bank', path: 'questions', icon: i(LibraryBooksIcon), page: () => <QuestionBank /> },
      { label: 'Assessments', path: 'assessments', icon: i(QuizIcon), page: () => <Assessments />, children: ['assessments/new', 'assessments/:id/edit'], childPage: () => <AssessmentBuilder /> },
      { label: 'Evaluation & Results', path: 'evaluation', icon: i(FactCheckIcon), page: () => <Evaluation /> },
      { label: 'Assignments', path: 'assignments', icon: i(AssignmentIcon), page: () => <AssignmentsStaff /> },
      { label: 'Placement Readiness', path: 'readiness', icon: i(TrackChangesIcon), page: () => <ReadinessStaff /> },
      { label: 'Certificates', path: 'certificates', icon: i(WorkspacePremiumIcon), page: () => <CertificatesStaff /> },
      { label: 'Announcements', path: 'announcements', icon: i(CampaignIcon), page: () => <Announcements /> },
      { label: 'Reports', path: 'reports', icon: i(AssessmentIcon), page: () => <Reports /> },
      { label: 'AI Tools', path: 'ai', icon: i(AutoAwesomeIcon), page: () => <AiAssistant /> },
      { label: 'Seats', path: 'seats', icon: i(CardMembershipIcon), page: () => <CollegeSubscription /> },
      { label: 'Institution & Settings', path: 'settings', icon: i(SettingsIcon), page: () => <Institution /> },
      { label: 'Audit Logs', path: 'audit', icon: i(ReceiptLongIcon), page: () => <AuditLogs /> },
      { label: 'Help & Support', path: 'support', icon: i(SupportAgentIcon), page: () => <Support /> },
      ...common('/admin'),
    ],
  },
  hod: {
    base: '/hod', title: 'Agnes CRT & LMS', subtitle: 'HOD / Training Coordinator',
    items: [
      { label: 'Dashboard', path: '', icon: i(DashboardIcon), page: (ctx) => <AdminDashboard department={ctx.user.department} /> },
      { label: 'Students', path: 'students', icon: i(GroupsIcon), page: () => <People type="student" /> },
      { label: 'Faculty', path: 'faculty', icon: i(SchoolIcon), page: () => <People type="faculty" /> },
      { label: 'Academic Structure', path: 'academics', icon: i(AccountTreeIcon), page: () => <Academics /> },
      { label: 'Courses & Training', path: 'courses', icon: i(MenuBookIcon), page: () => <Courses />, children: ['courses/:id'] },
      { label: 'Schedule', path: 'schedule', icon: i(CalendarMonthIcon), page: () => <Schedule /> },
      { label: 'Attendance', path: 'attendance', icon: i(EventAvailableIcon), page: () => <AttendanceStaff /> },
      { label: 'Question Bank', path: 'questions', icon: i(LibraryBooksIcon), page: () => <QuestionBank /> },
      { label: 'Assessments', path: 'assessments', icon: i(QuizIcon), page: () => <Assessments />, children: ['assessments/:id/edit'], childPage: () => <AssessmentBuilder /> },
      { label: 'Results', path: 'evaluation', icon: i(FactCheckIcon), page: () => <Evaluation /> },
      { label: 'Placement Readiness', path: 'readiness', icon: i(TrackChangesIcon), page: () => <ReadinessStaff /> },
      { label: 'Certificates', path: 'certificates', icon: i(WorkspacePremiumIcon), page: () => <CertificatesStaff /> },
      { label: 'Department Reports', path: 'reports', icon: i(AssessmentIcon), page: () => <Reports /> },
      ...common('/hod'),
    ],
  },
  faculty: {
    base: '/faculty', title: 'Agnes CRT & LMS', subtitle: 'Faculty Portal',
    items: [
      { label: 'Dashboard', path: '', icon: i(DashboardIcon), page: () => <FacultyDashboard /> },
      { label: 'My Courses', path: 'courses', icon: i(MenuBookIcon), page: () => <Courses />, children: ['courses/:id'] },
      { label: 'Sessions', path: 'schedule', icon: i(CalendarMonthIcon), page: () => <Schedule /> },
      { label: 'Attendance', path: 'attendance', icon: i(EventAvailableIcon), page: () => <AttendanceStaff /> },
      { label: 'Question Bank', path: 'questions', icon: i(LibraryBooksIcon), page: () => <QuestionBank /> },
      { label: 'Assessments', path: 'assessments', icon: i(QuizIcon), page: () => <Assessments />, children: ['assessments/new', 'assessments/:id/edit'], childPage: () => <AssessmentBuilder /> },
      { label: 'Evaluation', path: 'evaluation', icon: i(FactCheckIcon), page: () => <Evaluation /> },
      { label: 'Assignments', path: 'assignments', icon: i(AssignmentIcon), page: () => <AssignmentsStaff /> },
      { label: 'Certificates', path: 'certificates', icon: i(WorkspacePremiumIcon), page: () => <CertificatesStaff /> },
      { label: 'Batch Messages', path: 'messages', icon: i(CampaignIcon), page: () => <Announcements batchOnly /> },
      { label: 'Reports', path: 'reports', icon: i(AssessmentIcon), page: () => <Reports /> },
      { label: 'AI Assistant', path: 'ai', icon: i(AutoAwesomeIcon), page: () => <AiAssistant /> },
      ...common('/faculty'),
    ],
  },
  student: {
    base: '', title: 'Agnes CRT & LMS', subtitle: 'Learn • Practice • Excel',
    items: [
      { label: 'Dashboard', path: 'dashboard', icon: i(DashboardIcon), page: () => <StudentDashboard /> },
      { label: 'Courses', path: 'courses', icon: i(MenuBookIcon), page: () => <Courses />, children: ['courses/:id'] },
      { label: 'CRT Training', path: 'crt', icon: i(RocketLaunchIcon), page: () => <CrtTraining /> },
      { label: 'Timetable', path: 'timetable', icon: i(CalendarMonthIcon), page: () => <Schedule /> },
      { label: 'Exams', path: 'exams', icon: i(QuizIcon), page: () => <ExamCenter />, children: ['exams/:id/take'], childPage: () => <ExamRunner /> },
      { label: 'Assignments', path: 'assignments', icon: i(AssignmentIcon), page: () => <AssignmentsStudent /> },
      { label: 'Attendance', path: 'attendance', icon: i(EventAvailableIcon), page: () => <AttendanceStudent /> },
      { label: 'Results', path: 'results', icon: i(EmojiEventsIcon), page: () => <StudentResults /> },
      { label: 'Performance Analytics', path: 'analytics', icon: i(InsightsIcon), page: () => <Analytics /> },
      { label: 'Placement Readiness', path: 'readiness', icon: i(TrackChangesIcon), page: () => <ReadinessStudent /> },
      { label: 'Certificates', path: 'certificates', icon: i(WorkspacePremiumIcon), page: () => <MyCertificates /> },
      { label: 'AI Interview Prep', path: 'interview', icon: i(RecordVoiceOverIcon), page: () => <InterviewPrep /> },
      { label: 'AI Assistant', path: 'ai', icon: i(AutoAwesomeIcon), page: () => <AiAssistant /> },
      { label: 'Messages', path: 'messages', icon: i(MailOutlineIcon), page: () => <Messages /> },
      /* Profile and settings open from the account menu in the top bar, not the side menu */
      { label: 'My Profile', path: 'profile', icon: i(PersonOutlineIcon), page: () => <MyProfile />, hidden: true },
      { label: 'Settings', path: 'settings', icon: i(SettingsIcon), page: () => <MyProfile initialTab="settings" />, hidden: true },
      ...common(''),
    ],
  },
};

export const fullPath = (portal, item) => `${portal.base}/${item.path}`.replace(/\/+$/, '') || '/';

/* menu entries that depend on a college feature switched on by the Super Admin */
export const FEATURE_OF_PATH = { courses: 'lms', crt: 'crt', assessments: 'assessments', exams: 'assessments', evaluation: 'assessments', questions: 'assessments', results: 'assessments', certificates: 'certificates', readiness: 'readiness', reports: 'reports', analytics: 'reports', ai: 'ai', interview: 'ai' };


/* Side-menu groups per role. Every visible menu item belongs to one group (items not listed go to "More").
   A group with `flat` shows as a plain item; the others open as a dropdown with their items inside. */
const G = (label, icon, paths, flat = false) => ({ label, icon, paths, flat });

/* Small uppercase section labels in the side menu (OVERVIEW, LEARNING…), as in the design mockup.
   Each entry: [label, keys]. Keys are menu paths for list menus and category names for the College Admin's
   dropdown menu. Anything not listed falls into the last section. */
export const PORTAL_SECTIONS = {
  student: [['Overview', ['dashboard']], ['Learning', ['courses', 'crt', 'timetable', 'exams', 'assignments', 'attendance']], ['Performance', ['results', 'analytics', 'readiness', 'certificates']], ['Tools', ['interview', 'ai', 'messages', 'verify']]],
  super_admin: [['Overview', ['']], ['Colleges', ['colleges', 'onboarding', 'renewals']], ['Insights', ['analytics', 'rbac', 'audit']], ['Platform', ['support', 'settings']]],
  college_admin: [['Overview', ['Dashboard']], ['Academics', ['People & Academics', 'Learning & Training']], ['Assessment', ['Assessments & Results', 'Career & Certification']], ['Administration', ['Communication & Reports', 'Administration', 'More']]],
  hod: [['Overview', ['']], ['Academics', ['students', 'faculty', 'academics', 'courses', 'schedule', 'attendance']], ['Assessment', ['questions', 'assessments', 'evaluation', 'readiness', 'certificates']], ['Insights', ['reports', 'verify']]],
  faculty: [['Overview', ['']], ['Teaching', ['courses', 'schedule', 'attendance', 'assignments']], ['Assessment', ['questions', 'assessments', 'evaluation', 'certificates']], ['Tools', ['messages', 'reports', 'ai', 'verify']]],
};
const DASH = G('Dashboard', LayoutDashboard, [''], true);
export const PORTAL_GROUPS = {
  student: [
    G('Dashboard', LayoutDashboard, ['dashboard'], true),
    G('Learning Management', BookOpenCheck, ['courses', 'crt', 'timetable', 'assignments']),
    G('Examinations & Academics', GraduationCap, ['exams', 'attendance']),
    G('Performance & Results', TrendingUp, ['results', 'analytics']),
    G('Career & Placement', Briefcase, ['readiness', 'interview']),
    G('AI & Smart Tools', Sparkles, ['ai']),
    G('Communication', MessagesSquare, ['messages']),
    G('Certifications', BadgeCheck, ['certificates', 'verify']),
  ],
  super_admin: [
    DASH,
    G('Colleges & Onboarding', Building2, ['colleges', 'onboarding', 'renewals']),
    G('Analytics', BarChart3, ['analytics']),
    G('Security & Access', ShieldCheck, ['rbac', 'audit']),
    G('Platform', Settings2, ['support', 'settings']),
  ],
  college_admin: [
    DASH,
    G('People & Academics', Users, ['students', 'faculty', 'academics', 'attendance']),
    G('Learning & Training', BookOpenCheck, ['courses', 'crt', 'schedule', 'assignments']),
    G('Assessments & Results', ClipboardList, ['questions', 'assessments', 'evaluation']),
    G('Career & Certification', Briefcase, ['readiness', 'certificates', 'verify']),
    G('Communication & Reports', Megaphone, ['announcements', 'reports', 'ai']),
    G('Administration', Cog, ['seats', 'settings', 'audit', 'support']),
  ],
  hod: [
    DASH,
    G('People & Academics', Users, ['students', 'faculty', 'academics', 'attendance']),
    G('Learning & Training', BookOpenCheck, ['courses', 'schedule']),
    G('Assessments & Results', ClipboardList, ['questions', 'assessments', 'evaluation']),
    G('Career & Certification', Briefcase, ['readiness', 'certificates', 'verify']),
    G('Reports', BarChart3, ['reports']),
  ],
  faculty: [
    DASH,
    G('Teaching', BookOpenCheck, ['courses', 'schedule', 'attendance', 'assignments']),
    G('Assessments & Results', ClipboardList, ['questions', 'assessments', 'evaluation']),
    G('Communication & Tools', Megaphone, ['messages', 'reports', 'ai']),
    G('Certifications', BadgeCheck, ['certificates', 'verify']),
  ],
};
