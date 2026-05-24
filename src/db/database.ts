import { openDB, type IDBPDatabase } from 'idb';

export interface Unit {
  id?: number;
  name: string;
  createdAt: string;
}

export interface Department {
  id?: number;
  unitId: number;
  name: string;
  createdAt: string;
}

export interface Employee {
  id?: number;
  departmentId: number;
  employeeId: string;
  name: string;
  phone: string;
  createdAt: string;
}

export interface Objection {
  id?: number;
  employeeDbId: number;
  employeeId: string;
  employeeName: string;
  unitName: string;
  departmentName: string;
  description: string;
  priority: string;
  attachment?: string;
  status: 'মুলতুবি' | 'গ্রহণ করা হয়েছে' | 'প্রত্যাখ্যান';
  adminComment?: string;
  submittedAt: string;
}

export interface FormFieldConfig {
  id?: number;
  fieldKey: string;
  fieldLabel: string;
  enabled: boolean;
}

export interface AdminConfig {
  id?: number;
  key: string;
  value: string;
}

type DBEventCallback = () => void;
const listeners: Set<DBEventCallback> = new Set();

export function subscribe(cb: DBEventCallback) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function notify() {
  listeners.forEach(cb => cb());
}

let dbPromise: Promise<IDBPDatabase>;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB('MNRGroupDB_v2', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('units')) {
          const unitStore = db.createObjectStore('units', { keyPath: 'id', autoIncrement: true });
          unitStore.createIndex('name', 'name');
        }
        if (!db.objectStoreNames.contains('departments')) {
          const deptStore = db.createObjectStore('departments', { keyPath: 'id', autoIncrement: true });
          deptStore.createIndex('unitId', 'unitId');
          deptStore.createIndex('name', 'name');
        }
        if (!db.objectStoreNames.contains('employees')) {
          const empStore = db.createObjectStore('employees', { keyPath: 'id', autoIncrement: true });
          empStore.createIndex('departmentId', 'departmentId');
          empStore.createIndex('employeeId', 'employeeId');
          empStore.createIndex('phone', 'phone');
          empStore.createIndex('name', 'name');
        }
        if (!db.objectStoreNames.contains('objections')) {
          const objStore = db.createObjectStore('objections', { keyPath: 'id', autoIncrement: true });
          objStore.createIndex('employeeDbId', 'employeeDbId');
          objStore.createIndex('status', 'status');
          objStore.createIndex('submittedAt', 'submittedAt');
        }
        if (!db.objectStoreNames.contains('formFields')) {
          const ffStore = db.createObjectStore('formFields', { keyPath: 'id', autoIncrement: true });
          ffStore.createIndex('fieldKey', 'fieldKey');
        }
        if (!db.objectStoreNames.contains('adminConfig')) {
          const acStore = db.createObjectStore('adminConfig', { keyPath: 'id', autoIncrement: true });
          acStore.createIndex('key', 'key');
        }
      },
    });
  }
  return dbPromise;
}

// Generic CRUD helpers
export const db = {
  // Units
  units: {
    async toArray(): Promise<Unit[]> {
      const d = await getDB();
      return d.getAll('units');
    },
    async add(unit: Omit<Unit, 'id'>): Promise<number> {
      const d = await getDB();
      const id = await d.add('units', unit) as number;
      notify();
      return id;
    },
    async update(id: number, data: Partial<Unit>) {
      const d = await getDB();
      const existing = await d.get('units', id);
      if (existing) {
        await d.put('units', { ...existing, ...data });
        notify();
      }
    },
    async delete(id: number) {
      const d = await getDB();
      await d.delete('units', id);
      notify();
    },
    async get(id: number): Promise<Unit | undefined> {
      const d = await getDB();
      return d.get('units', id);
    },
  },
  // Departments
  departments: {
    async toArray(): Promise<Department[]> {
      const d = await getDB();
      return d.getAll('departments');
    },
    async add(dept: Omit<Department, 'id'>): Promise<number> {
      const d = await getDB();
      const id = await d.add('departments', dept) as number;
      notify();
      return id;
    },
    async update(id: number, data: Partial<Department>) {
      const d = await getDB();
      const existing = await d.get('departments', id);
      if (existing) {
        await d.put('departments', { ...existing, ...data });
        notify();
      }
    },
    async delete(id: number) {
      const d = await getDB();
      await d.delete('departments', id);
      notify();
    },
    async getByUnitId(unitId: number): Promise<Department[]> {
      const d = await getDB();
      return d.getAllFromIndex('departments', 'unitId', unitId);
    },
  },
  // Employees
  employees: {
    async toArray(): Promise<Employee[]> {
      const d = await getDB();
      return d.getAll('employees');
    },
    async add(emp: Omit<Employee, 'id'>): Promise<number> {
      const d = await getDB();
      const id = await d.add('employees', emp) as number;
      notify();
      return id;
    },
    async update(id: number, data: Partial<Employee>) {
      const d = await getDB();
      const existing = await d.get('employees', id);
      if (existing) {
        await d.put('employees', { ...existing, ...data });
        notify();
      }
    },
    async delete(id: number) {
      const d = await getDB();
      await d.delete('employees', id);
      notify();
    },
    async get(id: number): Promise<Employee | undefined> {
      const d = await getDB();
      return d.get('employees', id);
    },
    async getByDeptId(deptId: number): Promise<Employee[]> {
      const d = await getDB();
      return d.getAllFromIndex('employees', 'departmentId', deptId);
    },
    async getByPhone(phone: string): Promise<Employee | undefined> {
      const d = await getDB();
      return d.getFromIndex('employees', 'phone', phone);
    },
  },
  // Objections
  objections: {
    async toArray(): Promise<Objection[]> {
      const d = await getDB();
      return d.getAll('objections');
    },
    async add(obj: Omit<Objection, 'id'>): Promise<number> {
      const d = await getDB();
      const id = await d.add('objections', obj) as number;
      notify();
      return id;
    },
    async update(id: number, data: Partial<Objection>) {
      const d = await getDB();
      const existing = await d.get('objections', id);
      if (existing) {
        await d.put('objections', { ...existing, ...data });
        notify();
      }
    },
    async delete(id: number) {
      const d = await getDB();
      await d.delete('objections', id);
      notify();
    },
    async getByEmployeeDbId(employeeDbId: number): Promise<Objection[]> {
      const d = await getDB();
      return d.getAllFromIndex('objections', 'employeeDbId', employeeDbId);
    },
  },
  // FormFields
  formFields: {
    async toArray(): Promise<FormFieldConfig[]> {
      const d = await getDB();
      return d.getAll('formFields');
    },
    async add(ff: Omit<FormFieldConfig, 'id'>): Promise<number> {
      const d = await getDB();
      const id = await d.add('formFields', ff) as number;
      notify();
      return id;
    },
    async update(id: number, data: Partial<FormFieldConfig>) {
      const d = await getDB();
      const existing = await d.get('formFields', id);
      if (existing) {
        await d.put('formFields', { ...existing, ...data });
        notify();
      }
    },
    async delete(id: number) {
      const d = await getDB();
      await d.delete('formFields', id);
      notify();
    },
    async count(): Promise<number> {
      const d = await getDB();
      return d.count('formFields');
    },
  },
  // AdminConfig
  adminConfig: {
    async add(config: Omit<AdminConfig, 'id'>) {
      const d = await getDB();
      await d.add('adminConfig', config);
      notify();
    },
    async count(): Promise<number> {
      const d = await getDB();
      return d.count('adminConfig');
    },
  },
};

// Initialize default form fields
export async function initializeDefaults() {
  const count = await db.formFields.count();
  if (count === 0) {
    await db.formFields.add({ fieldKey: 'employeeId', fieldLabel: 'কর্মীর আইডি', enabled: true });
    await db.formFields.add({ fieldKey: 'unit', fieldLabel: 'ইউনিট / অফিস', enabled: true });
    await db.formFields.add({ fieldKey: 'department', fieldLabel: 'বিভাগ', enabled: true });
    await db.formFields.add({ fieldKey: 'description', fieldLabel: 'অভিযোগ / সমস্যা বর্ণনা', enabled: true });
    await db.formFields.add({ fieldKey: 'priority', fieldLabel: 'অগ্রাধিকার', enabled: true });
    await db.formFields.add({ fieldKey: 'attachment', fieldLabel: 'সংযুক্তি', enabled: true });
  }

  const adminCount = await db.adminConfig.count();
  if (adminCount === 0) {
    await db.adminConfig.add({ key: 'adminPhone', value: '01838047391' });
  }
}
