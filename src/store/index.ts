import { configureStore } from '@reduxjs/toolkit';
import { authApi } from '../api/auth';
import { invoiceApi } from '../api/invoice';
import { itemApi } from '../api/item';

export const store = configureStore({
  reducer: {
    [authApi.reducerPath]: authApi.reducer,
    [invoiceApi.reducerPath]: invoiceApi.reducer,
    [itemApi.reducerPath]: itemApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(authApi.middleware, invoiceApi.middleware, itemApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
