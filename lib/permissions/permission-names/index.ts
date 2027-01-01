import { createPermissions as create } from "./default-permissions";

export const PERMISSIONS = {
  user: create("USER"),
  profile: {
    education: create("PROFILE_EDUCATION"),
    certificates: create("PROFILE_CERTIFICATES"),
    qualification: create("PROFILE_QUALIFICATION"),
    addressInfo: create("PROFILE_ADDRESS_INFO"),
    maritalStatus: create("PROFILE_MARITAL_STATUS"),
    courses: create("PROFILE_COURSES"),
    employmentInfo: create("PROFILE_EMPLOYMENT_INFO"),
    familyInfo: create("PROFILE_FAMILY_INFO"),
    cv: create("PROFILE_CV"),
    borderNumber: create("PROFILE_BORDER_NUMBER"),
    privileges: create("PROFILE_PRIVILEGES"),
    contactInfo: create("PROFILE_CONTACT_INFO"),
    bankInfo: create("PROFILE_BANK_INFO"),
    personalInfo: create("PROFILE_PERSONAL_INFO"),
    salaryInfo: create("PROFILE_SALARY_INFO"),
    aboutMe: create("PROFILE_ABOUT_ME"),
    residenceInfo: create("PROFILE_RESIDENCE_INFO"),
    experience: create("PROFILE_EXPERIENCE"),
    workLicense: create("PROFILE_WORK_LICENSE"),
    socialMedia: create("PROFILE_SOCIAL_MEDIA"),
    contractWork: create("PROFILE_CONTRACT_WORK"),
    jobOffer: create("PROFILE_JOB_OFFER"),
    passportInfo: create("PROFILE_PASSPORT_INFO"),
  },
  company: create("COMPANY"),
  companyAccessProgram: create("COMPANY_ACCESS_PROGRAM"),
  package: create("PACKAGE"),
  companyProfile: {
    legalData: create("COMPANY_PROFILE_LEGAL_DATA"),
    officialDocument: create("COMPANY_PROFILE_OFFICIAL_DOCUMENT"),
    branch: create("COMPANY_PROFILE_BRANCH"),
    address: create("COMPANY_PROFILE_ADDRESS"),
    officialData: create("COMPANY_PROFILE_OFFICIAL_DATA"),
    supportData: create("COMPANY_PROFILE_SUPPORT_DATA"),
  },
  organization: {
    branch: create("ORGANIZATION_BRANCH"),
    department: create("ORGANIZATION_DEPARTMENT"),
    jobType: create("ORGANIZATION_JOB_TYPE"),
    users: create("ORGANIZATION_USERS"),
    management: create("ORGANIZATION_MANAGEMENT"),
    jobTitle: create("ORGANIZATION_JOB_TITLE"),
  },
  userProfile: {
    contact: create("USER_PROFILE_CONTACT"),
    identity: create("USER_PROFILE_IDENTITY"),
    data: create("USER_PROFILE_DATA"),
  },
  permission: create("PERMISSION"),
  loginWay: create("LOGIN_WAY"),
  role: create("ROLE"),
  country: create("COUNTRY", ["LIST"]),
  driver: create("DRIVER"),
  identifier: create("IDENTIFIER"),
  subEntity: create("SUB_ENTITY"),
  /** settings.program-settings*academic-data: universities, qualifications, specializations */
  academicData: create("ACADEMIC_DATA", ["CREATE", "UPDATE", "DELETE"]),
  activityLogs: create("LOG"),
  attendance: {
    settings: create("EMPLOYEE_ATTENDANCE_CONSTRAINTS"),
    attendance_departure: {
      ...create("EMPLOYEE_ATTENDANCE"),
      map: "EMPLOYEE_ATTENDANCE_MAP",
    },
  },
  vacations: {
    settings: {
      leaveType: create("LEAVE_TYPE"),
      leavePolicy: {
        ...create("LEAVE_POLICY"),
        /** human-resources.settings*leave-policy.assign — assign leave policies to a user */
        assign: "LEAVE_POLICY_ASSIGN",
      },
      leavePolicyCategory: create("LEAVE_POLICY_CATEGORY"),
      publicHoliday: create("PUBLIC_HOLIDAY"),
    },
    /** human-resources.leave-requests*leave-request.* — admin leave-requests list */
    leaveRequests: create("LEAVE_REQUEST"),
    /** human-resources.advance-requests*advance-request.* — admin advance-requests list */
    advanceRequests: create("ADVANCE_REQUEST"),
  },
  crm: {
    settings: create("CLIENT_SETTING"),
    broker: create("BROKER"),
    clients: create("CLIENT"),
    pricesOffers: create("PRICE_OFFER"),
    serviceSettings: create("TERM_SERVICE_SETTING"),
    termSettings: create("TERM_SETTING"),
  },
  library: {
    folder: create("FOLDER"),
    file: {
      ...create("FILE"),
      share: "FILE_SHARE",
    },
  },
  CMS: {
    categories: create("CATEGORY_WEBSITE_CMS"),
    projects: create("WEBSITE_PROJECT"),
    projectsTypes: create("WEBSITE_PROJECT_SETTING"),
    icons: create("WEBSITE_ICON"),
    mainSettings: create("WEBSITE_HOME_PAGE_SETTING"),
    aboutSetting: create("WEBSITE_ABOUT_US"),
    termsConditions: create("WEBSITE_TERM_AND_CONDITION"),
    news: create("WEBSITE_NEWS"),
    founder: create("FOUNDER"),
    services: create("WEBSITE_SERVICE"),
    ourServices: create("WEBSITE_OUR_SERVICE"),
    communicationSettings: {
      contactData: create("WEBSITE_CONTACT_INFO"),
      addresses: create("WEBSITE_ADDRESS"),
      socialLinks: create("SOCIAL_MEDIA_LINK"),
    },
    themeSetting: create("WEBSITE_THEME"),
    communicationContactMessages: create("WEBSITE_CONTACT_MESSAGE"),
    themes: create("WEBSITE_THEME_SETTING"),
    BookStore: create("WEBSITE_BOOK_STORE"),
  },
  /** Approval steps. The same screen serves several programs, each with its own permission. */
  procedureSettings: {
    hr: create("HR_PROCEDURE_SETTING", ["VIEW", "UPDATE"]),
    crm: create("CLIENT_PROCEDURE_SETTING", ["VIEW", "UPDATE"]),
    workPanel: create("TASK_DISTRIBUTION_SETTING", ["VIEW", "UPDATE"]),
  },
  /** human-resources.settings*medical-insurance */
  medicalInsurance: create("MEDICAL_INSURANCE", [
    "LIST",
    "CREATE",
    "UPDATE",
    "DELETE",
  ]),
  /** human-resources.settings*advance-policy */
  advancePolicy: {
    ...create("ADVANCE_POLICY", ["LIST", "VIEW", "CREATE", "UPDATE", "DELETE"]),
    assign: "ADVANCE_POLICY_ASSIGN",
  },
  employeeTask: {
    /** employee-task.reports.view */
    report: create("EMPLOYEE_TASK_REPORT", ["VIEW"]),
  },
  projectType: create("PROJECT_TYPE"),
  projectManagement: create("PROJECT_MANAGEMENT"),
  projectNotification: create("PROJECT_NOTIFICATION", ["EXPORT"]),
  projectRequirement: create("PROJECT_REQUIREMENT"),
  clientRequest: create("CLIENT_REQUEST"),
  ecommerce: {
    banner: create("ECOMMERCE_BANNER"),
    coupon: create("ECOMMERCE_COUPON"),
    dashboard: {
      ...create("ECOMMERCE_DASHBOARD"),
      ordersChart: "ECOMMERCE_DASHBOARD_ORDERS_CHART",
      warehousesTable: "ECOMMERCE_DASHBOARD_WAREHOUSES_TABLE",
    },
    dealDay: create("ECOMMERCE_DEAL_DAY"),
    brand: create("ECOMMERCE_ECO_BRAND"),
    category: create("ECOMMERCE_CATEGORY"),
    product: create("ECOMMERCE_PRODUCT"),
    featureDeal: create("ECOMMERCE_FEATURE_DEAL"),
    flashDeal: create("ECOMMERCE_FLASH_DEAL"),
    order: {
      ...create("ECOMMERCE_ORDER"),
      updateStatus: "ECOMMERCE_ORDER_UPDATE_STATUS",
    },
    socialMedia: create("ECOMMERCE_SOCIAL_MEDIA"),
    warehouse: create("ECOMMERCE_WAREHOUSE"),
    page: create("ECOMMERCE_PAGE"),
    feature: create("ECOMMERCE_FEATURE"),
    storeBranch: create("ECOMMERCE_STORE_BRANCH"),
    paymentMethod: create("ECOMMERCE_PAYMENT_METHOD"),
  },
  /** human-resources.reports: reports built with the wizard, and their saved templates */
  hrReports: {
    report: {
      ...create("REPORT", ["LIST", "VIEW", "CREATE", "DELETE"]),
      download: "REPORT_DOWNLOAD",
      regenerate: "REPORT_REGENERATE",
    },
    template: create("REPORT_TEMPLATE", [
      "LIST",
      "VIEW",
      "CREATE",
      "UPDATE",
      "DELETE",
    ]),
  },
  humanResources: {
    charts: create("HUMAN_RESOURCES_CHARTS"),
    procedures: create("HUMAN_RESOURCES_PROCEDURES"),
    services: create("HUMAN_RESOURCES_SERVICES"),
  },
  /**
   * human-resources.forums — forum management dashboard.
   * `ARCHIVE` / `RESTORE` are not part of the default action set, so they are
   * spelled out the same way as `vacations.settings.leavePolicy.assign`.
   */
  forum: {
    ...create("FORUM"),
    archive: "FORUM_ARCHIVE",
    restore: "FORUM_RESTORE",
    group: {
      ...create("FORUM_GROUP"),
      archive: "FORUM_GROUP_ARCHIVE",
      restore: "FORUM_GROUP_RESTORE",
    },
    member: create("FORUM_MEMBER"),
    admin: create("FORUM_ADMIN"),
    announcement: create("FORUM_ANNOUNCEMENT"),
    report: create("FORUM_REPORT"),
    activity: create("FORUM_ACTIVITY"),
  },
};
