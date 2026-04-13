import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_BASE_URL } from './config';

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    prepareHeaders: (headers) => {
      const authToken = document.cookie
        .split('; ')
        .find((cookie) => cookie.startsWith('auth_token='))
        ?.split('=')[1];

      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }

      return headers;
    },
  }),
  endpoints: (builder) => ({
    login: builder.mutation<{ token: string }, { email: string; password: string; rememberMe: boolean }>({
      query: (credentials) => ({
        url: '/Auth/Login',
        method: 'POST',
        body: credentials,
      }),
    }),
    signup: builder.mutation<{ token: string }, FormData>({
      query: (formData) => ({
        url: '/Auth/Signup',
        method: 'POST',
        body: formData,
      }),
    }),
  }),
});

export const { useLoginMutation, useSignupMutation } = authApi;
