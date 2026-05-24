import { createContext, useContext, useState, type ReactNode } from 'react';

type Language = 'bn' | 'en';

const translations = {
  bn: {
    appName: 'MNR Group',
    appSubtitle: 'অভিযোগ ব্যবস্থাপনা সিস্টেম',
    online: 'অনলাইন',
    offline: 'অফলাইন',
    login: 'লগইন করুন',
    logout: 'লগআউট',
    save: 'সংরক্ষণ',
    cancel: 'বাতিল',
    add: 'যোগ করুন',
    edit: 'সম্পাদনা',
    delete: 'মুছুন',
    search: 'খুঁজুন',
    reset: 'রিসেট',
    confirm: 'নিশ্চিত',
    close: 'বন্ধ',
    loading: 'লোড হচ্ছে...',
    noData: 'কোনো তথ্য পাওয়া যায়নি',

    // Login
    employeeIdOrPhone: 'কর্মী আইডি',
    enterIdOrPhone: 'আপনার কর্মী আইডি লিখুন',
    phoneNumber: 'ফোন নম্বর',
    enterPhone: 'আপনার ফোন নম্বর লিখুন',
    verifying: 'যাচাই করা হচ্ছে...',
    idNotRegistered: 'এই আইডি নিবন্ধিত নয়। অনুগ্রহ করে এডমিনের সাথে যোগাযোগ করুন।',
    phoneNotRegistered: 'এই ফোন নম্বরটি নিবন্ধিত নয়। অনুগ্রহ করে এডমিনের সাথে যোগাযোগ করুন।',
    loginError: 'লগইন করতে সমস্যা হয়েছে।',
    loginHint: 'আপনার কর্মী আইডি দিয়ে লগইন করুন',

    // Admin Panel
    adminPanel: 'এডমিন প্যানেল',
    dashboard: 'ড্যাশবোর্ড',
    organization: 'সংগঠন',
    objections: 'অভিযোগ',
    settings: 'সেটিংস',

    // Dashboard
    totalUnits: 'মোট ইউনিট',
    totalDepts: 'মোট বিভাগ',
    totalEmployees: 'মোট কর্মী',
    totalObjections: 'মোট অভিযোগ',
    pendingObjections: 'মুলতুবি অভিযোগ',
    acceptedObjections: 'গৃহীত অভিযোগ',
    rejectedObjections: 'প্রত্যাখ্যাত অভিযোগ',
    recentObjections: 'সাম্প্রতিক অভিযোগ',
    quickStats: 'দ্রুত পরিসংখ্যান',

    // Organization
    unit: 'ইউনিট',
    units: 'ইউনিট সমূহ',
    department: 'বিভাগ',
    departments: 'বিভাগ সমূহ',
    employee: 'কর্মী',
    employees: 'কর্মী সমূহ',
    addUnit: 'নতুন ইউনিট / অফিস যোগ করুন',
    addDept: 'বিভাগ যোগ করুন',
    addEmployee: 'কর্মী যোগ করুন',
    unitName: 'ইউনিট / অফিসের নাম',
    deptName: 'বিভাগের নাম',
    employeeName: 'কর্মীর নাম',
    employeeId: 'কর্মীর আইডি',
    phone: 'ফোন নম্বর',
    hrAdmin: 'HR এডমিন',
    hrAdminLabel: 'HR এডমিন',
    deleteUnitConfirm: 'এই ইউনিট এবং এর সকল বিভাগ ও কর্মী মুছে যাবে। আপনি কি নিশ্চিত?',
    deleteDeptConfirm: 'এই বিভাগ এবং এর সকল কর্মী মুছে যাবে। আপনি কি নিশ্চিত?',
    deleteEmpConfirm: 'এই কর্মীকে মুছে ফেলতে চান?',
    noUnits: 'কোনো ইউনিট যোগ করা হয়নি',
    addFirstUnit: 'উপরে নতুন ইউনিট যোগ করুন',

    // Objections
    objectionDescription: 'অভিযোগ / সমস্যা বর্ণনা',
    priority: 'অগ্রাধিকার',
    priorityHigh: 'উচ্চ',
    priorityMedium: 'মাঝারি',
    priorityLow: 'নিম্ন',
    attachment: 'সংযুক্তি',
    status: 'অবস্থা',
    pending: 'মুলতুবি',
    accepted: 'গ্রহণ করা হয়েছে',
    rejected: 'প্রত্যাখ্যান',
    accept: 'গ্রহণ',
    reject: 'প্রত্যাখ্যান',
    comment: 'মন্তব্য',
    adminComment: 'এডমিন মন্তব্য',
    writeComment: 'মন্তব্য লিখুন...',
    submittedDate: 'জমা দেওয়ার তারিখ',
    allStatus: 'সব অবস্থা',
    allPriority: 'সব অগ্রাধিকার',
    filterReset: 'ফিল্টার রিসেট',
    totalCount: 'মোট',
    items: 'টি',
    deleteObjectionConfirm: 'আপনি কি এই অভিযোগটি মুছে ফেলতে চান?',
    print: 'প্রিন্ট',
    noObjections: 'কোনো অভিযোগ পাওয়া যায়নি',
    searchObjections: 'অভিযোগ খুঁজুন (বিভাগ, ইউনিট)...',
    searchComplaints: 'অভিযোগ খুঁজুন (বিভাগ, বর্ণনা)...',
    answer: 'উত্তর দিন',
    hrAnswer: 'HR উত্তর',
    writeAnswer: 'আপনার উত্তর লিখুন...',

    // Settings
    formFieldControl: 'ফর্ম ফিল্ড নিয়ন্ত্রণ',
    formFieldDesc: 'কর্মী ফর্মে কোন ফিল্ড দেখানো হবে তা নির্ধারণ করুন',
    fieldKey: 'ফিল্ড কী (ইংরেজিতে)',
    fieldLabel: 'ফিল্ড লেবেল (বাংলায়)',
    fieldName: 'ফিল্ড নাম',
    fieldStatus: 'অবস্থা',
    action: 'অ্যাকশন',
    enabled: 'চালু',
    disabled: 'বন্ধ',
    deleteFieldConfirm: 'এই ফিল্ডটি মুছে ফেলতে চান?',
    language: 'ভাষা',

    // Employee Page
    submitObjection: 'অভিযোগ জমা দিন',
    myObjections: 'আমার অভিযোগ সমূহ',
    totalSubmitted: 'মোট জমা দেওয়া অভিযোগ',
    answered: 'উত্তর / গ্রহণ করা',
    pendingCount: 'মুলতুবি',
    selectUnit: 'ইউনিট / অফিস',
    selectDept: 'বিভাগ',
    descriptionPlaceholder: 'আপনার অভিযোগ বা সমস্যা বিস্তারিত লিখুন...',
    submitting: 'জমা দেওয়া হচ্ছে...',
    submit: 'জমা দিন',
    objectionSuccess: 'আপনার অভিযোগ সফলভাবে জমা হয়েছে',

    // Complaints view
    complaintsByDept: 'বিভাগ অনুযায়ী অভিযোগ',
    excelDownload: 'এক্সেল ডাউনলোড',
    monthlyComplaints: 'মাসিক অভিযোগ',
    answers: 'উত্তরসমূহ',
    editComplaint: 'অভিযোগ সম্পাদনা',
    deleteComplaintConfirm: 'এই অভিযোগটি মুছে ফেলতে চান?',
  },
  en: {
    appName: 'MNR Group',
    appSubtitle: 'Complaint Management System',
    online: 'Online',
    offline: 'Offline',
    login: 'Login',
    logout: 'Logout',
    save: 'Save',
    cancel: 'Cancel',
    add: 'Add',
    edit: 'Edit',
    delete: 'Delete',
    search: 'Search',
    reset: 'Reset',
    confirm: 'Confirm',
    close: 'Close',
    loading: 'Loading...',
    noData: 'No data found',

    employeeIdOrPhone: 'Employee ID',
    enterIdOrPhone: 'Enter your Employee ID',
    phoneNumber: 'Phone Number',
    enterPhone: 'Enter your phone number',
    verifying: 'Verifying...',
    idNotRegistered: 'This ID is not registered. Please contact admin.',
    phoneNotRegistered: 'This phone number is not registered. Please contact admin.',
    loginError: 'Login failed.',
    loginHint: 'Login with your Employee ID',

    adminPanel: 'Admin Panel',
    dashboard: 'Dashboard',
    organization: 'Organization',
    objections: 'Complaints',
    settings: 'Settings',

    totalUnits: 'Total Units',
    totalDepts: 'Total Departments',
    totalEmployees: 'Total Employees',
    totalObjections: 'Total Complaints',
    pendingObjections: 'Pending',
    acceptedObjections: 'Accepted',
    rejectedObjections: 'Rejected',
    recentObjections: 'Recent Complaints',
    quickStats: 'Quick Statistics',

    unit: 'Unit',
    units: 'Units',
    department: 'Department',
    departments: 'Departments',
    employee: 'Employee',
    employees: 'Employees',
    addUnit: 'Add new Unit / Office',
    addDept: 'Add Department',
    addEmployee: 'Add Employee',
    unitName: 'Unit / Office Name',
    deptName: 'Department Name',
    employeeName: 'Employee Name',
    employeeId: 'Employee ID',
    phone: 'Phone Number',
    hrAdmin: 'HR Admin',
    hrAdminLabel: 'HR Admin',
    deleteUnitConfirm: 'This unit and all its departments & employees will be deleted. Are you sure?',
    deleteDeptConfirm: 'This department and all its employees will be deleted. Are you sure?',
    deleteEmpConfirm: 'Delete this employee?',
    noUnits: 'No units added yet',
    addFirstUnit: 'Add a new unit above',

    objectionDescription: 'Complaint / Issue Description',
    priority: 'Priority',
    priorityHigh: 'High',
    priorityMedium: 'Medium',
    priorityLow: 'Low',
    attachment: 'Attachment',
    status: 'Status',
    pending: 'Pending',
    accepted: 'Accepted',
    rejected: 'Rejected',
    accept: 'Accept',
    reject: 'Reject',
    comment: 'Comment',
    adminComment: 'Admin Comment',
    writeComment: 'Write a comment...',
    submittedDate: 'Submission Date',
    allStatus: 'All Status',
    allPriority: 'All Priority',
    filterReset: 'Reset Filters',
    totalCount: 'Total',
    items: '',
    deleteObjectionConfirm: 'Do you want to delete this complaint?',
    print: 'Print',
    noObjections: 'No complaints found',
    searchObjections: 'Search complaints (department, unit)...',
    searchComplaints: 'Search complaints (department, description)...',
    answer: 'Answer',
    hrAnswer: 'HR Answer',
    writeAnswer: 'Write your answer...',

    formFieldControl: 'Form Field Control',
    formFieldDesc: 'Manage which fields are shown in the employee form',
    fieldKey: 'Field Key (English)',
    fieldLabel: 'Field Label',
    fieldName: 'Field Name',
    fieldStatus: 'Status',
    action: 'Action',
    enabled: 'Enabled',
    disabled: 'Disabled',
    deleteFieldConfirm: 'Delete this field?',
    language: 'Language',

    submitObjection: 'Submit Complaint',
    myObjections: 'My Complaints',
    totalSubmitted: 'Total Submitted',
    answered: 'Answered / Accepted',
    pendingCount: 'Pending',
    selectUnit: 'Unit / Office',
    selectDept: 'Department',
    descriptionPlaceholder: 'Describe your complaint or issue in detail...',
    submitting: 'Submitting...',
    submit: 'Submit',
    objectionSuccess: 'Your complaint has been submitted successfully',

    complaintsByDept: 'Complaints by Department',
    excelDownload: 'Excel Download',
    monthlyComplaints: 'Monthly Complaints',
    answers: 'Answers',
    editComplaint: 'Edit Complaint',
    deleteComplaintConfirm: 'Do you want to delete this complaint?',
  },
};

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: typeof translations.bn;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'bn',
  setLang: () => {},
  t: translations.bn,
});

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('mnr-lang') as Language) || 'bn';
  });

  const handleSetLang = (newLang: Language) => {
    setLang(newLang);
    localStorage.setItem('mnr-lang', newLang);
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang: handleSetLang, t: translations[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
};
