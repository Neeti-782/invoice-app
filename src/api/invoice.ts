import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_BASE_URL } from './config';

export type InvoiceLineDto = {
  rowNo: number;
  itemID: number;
  description: string;
  quantity: number;
  rate: number;
  discountPct: number;
};

export type InvoiceListDto = {
  primaryKeyID?: number;
  invoiceID: number;
  invoiceNo: string;
  invoiceDate: string;
  customerName: string;
  address?: string | null;
  city?: string | null;
  taxPercentage: number;
  notes?: string | null;
  lines?: InvoiceLineDto[];
  subTotal: number;
  taxAmount?: number;
  invoiceAmount?: number;
  totalItems?: number;
  createdByUserName?: string;
  createdOn?: string;
  updatedByUserName?: string;
  updatedOn?: string | null;
};

export type InvoiceResponse = {
  invoiceID?: number;
  invoiceNumber: string;
  date: string;
  customerName: string;
  address?: string | null;
  city?: string | null;
  notes?: string | null;
  lines?: InvoiceLineDto[];
  items?: unknown[];
  subTotal: number;
  taxPercent: number;
  taxAmount?: number;
  invoiceAmount?: number;
  totalItems?: number;
  updatedOn?: string | null;
};

export type InvoiceQueryArgs = {
  invoiceID?: number;
  from?: string;
  to?: string;
};

export type InvoiceDateRange = { from: string; to: string };

export type Trend12mRow = {
  monthStart: string;
  invoiceCount: number;
  amountSum: number;
};

export type TopItemRow = {
  itemID: number | null;
  itemName: string;
  amountSum: number;
};

export type InvoiceMetricsRow = {
  invoiceCount: number;
  totalAmount: number;
};

export type InvoiceMutationRequest = {
  invoiceID?: number | null;
  updatedOn?: string | null;
  invoiceNo: number;
  invoiceDate: string;
  customerName: string;
  address?: string | null;
  city?: string | null;
  taxPercentage: number;
  notes?: string | null;
  lines: InvoiceLineDto[];
};

export type InvoiceMutationResponse = {
  primaryKeyID: number;
  updatedOn: string | null;
  additionalResponseData?: {
    SubTotal: number;
    TaxAmount: number;
    InvoiceAmount: number;
  };
  nofRecordsEffected: number;
};

const buildQueryString = (query: InvoiceQueryArgs | void) => {
  const params = new URLSearchParams();

  if (query?.invoiceID != null) {
    params.set('InvoiceID', query.invoiceID.toString());
  }
  if (query?.from) {
    params.set('fromDate', query.from);
  }
  if (query?.to) {
    params.set('toDate', query.to);
  }

  const qs = params.toString();
  return qs ? `?${qs}` : '';
};

const convertInvoiceListDto = (invoice: InvoiceListDto): InvoiceResponse => ({
  invoiceID: invoice.invoiceID,
  invoiceNumber: invoice.invoiceNo,
  date: invoice.invoiceDate,
  customerName: invoice.customerName,
  address: invoice.address ?? null,
  city: invoice.city ?? null,
  notes: invoice.notes ?? null,
  lines: invoice.lines,
  items: invoice.lines ?? [],
  subTotal: invoice.subTotal,
  taxPercent: invoice.taxPercentage,
  taxAmount: invoice.taxAmount,
  invoiceAmount: invoice.invoiceAmount,
  totalItems: invoice.totalItems ?? invoice.lines?.length ?? 0,
  updatedOn: invoice.updatedOn ?? null,
});

export function deriveInvoiceMetrics(invoices: InvoiceResponse[]): {
  count: number;
  total: number;
} {
  const total = invoices.reduce((sum, inv) => {
    const tax = inv.subTotal * (inv.taxPercent / 100);
    return sum + inv.subTotal + tax;
  }, 0);
  return { count: invoices.length, total };
}

const prepareHeaders = (headers: Headers) => {
  const authToken = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('auth_token='))
    ?.split('=')[1];

  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  return headers;
};

export const invoiceApi = createApi({
  reducerPath: 'invoiceApi',
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    prepareHeaders,
  }),
  tagTypes: ['Invoice'],
  endpoints: (builder) => ({
    getInvoices: builder.query<InvoiceResponse[], InvoiceQueryArgs | void>({
      query: (args) => ({
        url: `/Invoice/GetList${buildQueryString(args)}`,
        method: 'GET',
      }),
      transformResponse: (response: unknown): InvoiceResponse[] => {
        if (!Array.isArray(response)) return [];
        return response.map((invoice) =>
          convertInvoiceListDto(invoice as InvoiceListDto)
        );
      },
      providesTags: ['Invoice'],
    }),

    getInvoice: builder.query<InvoiceResponse, number>({
      query: (invoiceID) => ({
        url: `/Invoice/${invoiceID}`,
        method: 'GET',
      }),
      transformResponse: (response: unknown): InvoiceResponse =>
        convertInvoiceListDto(response as InvoiceListDto),
      providesTags: ['Invoice'],
    }),

    getInvoiceTrend12m: builder.query<Trend12mRow[], string | void>({
      query: (asOf) => ({
        url: `/Invoice/GetTrend12m${asOf ? `?asOf=${encodeURIComponent(asOf)}` : ''}`,
        method: 'GET',
      }),
      transformResponse: (response: unknown): Trend12mRow[] => {
        if (!Array.isArray(response)) return [];
        return response as Trend12mRow[];
      },
      providesTags: ['Invoice'],
    }),

    getTopItems: builder.query<TopItemRow[], { topN?: number; from?: string; to?: string } | void>(
      {
        query: (args) => {
          const params = new URLSearchParams();
          if (args?.topN != null) params.set('topN', args.topN.toString());
          if (args?.from) params.set('fromDate', args.from);
          if (args?.to) params.set('toDate', args.to);
          const qs = params.toString();
          return {
            url: `/Invoice/TopItems${qs ? `?${qs}` : ''}`,
            method: 'GET',
          };
        },
        transformResponse: (response: unknown): TopItemRow[] => {
          if (!Array.isArray(response)) return [];
          return response as TopItemRow[];
        },
        providesTags: ['Invoice'],
      }
    ),

    getInvoiceMetrics: builder.query<InvoiceMetricsRow[], InvoiceQueryArgs | void>({
      query: (args) => ({
        url: `/Invoice/GetMetrices${buildQueryString(args)}`,
        method: 'GET',
      }),
      transformResponse: (response: unknown): InvoiceMetricsRow[] => {
        if (!Array.isArray(response)) return [];
        return response as InvoiceMetricsRow[];
      },
      providesTags: ['Invoice'],
    }),

    deleteInvoice: builder.mutation<void, number>({
      query: (invoiceID) => ({
        url: `/Invoice/${invoiceID}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Invoice'],
    }),

    updateInsertInvoice: builder.mutation<
      InvoiceMutationResponse,
      InvoiceMutationRequest
    >({
      query: (body) => {
        const payload = {
          invoiceID: body.invoiceID,
          updatedOn: body.updatedOn ?? null,
          invoiceNo: body.invoiceNo,
          invoiceDate: body.invoiceDate,
          customerName: body.customerName,
          address: body.address ?? null,
          city: body.city ?? null,
          taxPercentage: body.taxPercentage,
          notes: body.notes ?? null,
          lines: body.lines,
        };

        return {
          url: '/Invoice',
          method: body.invoiceID ? 'PUT' : 'POST',
          body: payload,
        };
      },
      invalidatesTags: ['Invoice'],
    }),
  }),
});

export const {
  useGetInvoicesQuery,
  useGetInvoiceQuery,
  useGetInvoiceTrend12mQuery,
  useGetTopItemsQuery,
  useGetInvoiceMetricsQuery,
  useDeleteInvoiceMutation,
  useUpdateInsertInvoiceMutation,
} = invoiceApi;
