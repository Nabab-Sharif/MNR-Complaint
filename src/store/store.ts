import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface AuthState {
  isAdmin: boolean;
  isEmployee: boolean;
  isHrAdmin: boolean;
  isUnitAdmin: boolean;
  employeeDbId: string | null;
  employeeName: string;
  employeeId: string;
  phone: string;
  unitId: string | null;
  unitName: string;
  departmentId: string | null;
  departmentName: string;
  unitAdminId: string | null;
  unitAdminName: string;
}

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    isAdmin: false,
    isEmployee: false,
    isHrAdmin: false,
    isUnitAdmin: false,
    employeeDbId: null,
    employeeName: '',
    employeeId: '',
    phone: '',
    unitId: null,
    unitName: '',
    departmentId: null,
    departmentName: '',
    unitAdminId: null,
    unitAdminName: '',
  } as AuthState,
  reducers: {
    loginAdmin(state) {
      state.isAdmin = true;
      state.isEmployee = false;
      state.isHrAdmin = false;
      state.isUnitAdmin = false;
    },
    loginEmployee(state, action: PayloadAction<{
      id: string; name: string; phone: string; employeeId: string;
      unitId: string; unitName: string; departmentId: string; departmentName: string;
      isHrAdmin: boolean;
    }>) {
      state.isEmployee = true;
      state.isAdmin = false;
      state.isUnitAdmin = false;
      state.isHrAdmin = action.payload.isHrAdmin;
      state.employeeDbId = action.payload.id;
      state.employeeName = action.payload.name;
      state.employeeId = action.payload.employeeId;
      state.phone = action.payload.phone;
      state.unitId = action.payload.unitId;
      state.unitName = action.payload.unitName;
      state.departmentId = action.payload.departmentId;
      state.departmentName = action.payload.departmentName;
    },
    loginUnitAdmin(state, action: PayloadAction<{ unitId: string; unitName: string }>) {
      state.isUnitAdmin = true;
      state.isAdmin = false;
      state.isEmployee = false;
      state.isHrAdmin = false;
      state.unitAdminId = action.payload.unitId;
      state.unitAdminName = action.payload.unitName;
    },
    logout(state) {
      state.isAdmin = false;
      state.isEmployee = false;
      state.isHrAdmin = false;
      state.isUnitAdmin = false;
      state.employeeDbId = null;
      state.employeeName = '';
      state.employeeId = '';
      state.phone = '';
      state.unitId = null;
      state.unitName = '';
      state.departmentId = null;
      state.departmentName = '';
      state.unitAdminId = null;
      state.unitAdminName = '';
    },
  },
});

interface OnlineState {
  isOnline: boolean;
}

const onlineSlice = createSlice({
  name: 'online',
  initialState: { isOnline: navigator.onLine } as OnlineState,
  reducers: {
    setOnline(state, action: PayloadAction<boolean>) {
      state.isOnline = action.payload;
    },
  },
});

export const { loginAdmin, loginEmployee, loginUnitAdmin, logout } = authSlice.actions;
export const { setOnline } = onlineSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    online: onlineSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
