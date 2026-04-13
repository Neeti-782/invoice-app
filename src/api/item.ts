import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_BASE_URL } from "./config";

export type ItemDto = {
  itemID: number;
  itemName?: string;
  description?: string;
  saleRate?: number;
  discountPct?: number;
  picture?: string;
  updatedOn?: string;
};

const getToken = () =>
  document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("auth_token="))
    ?.split("=")[1];

export const itemApi = createApi({
  reducerPath: "itemApi",
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    prepareHeaders: (headers) => {
      const token = getToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),

  tagTypes: ["Item"],

  endpoints: (builder) => ({
    getItems: builder.query<ItemDto[], number | void>({
      query: (itemID) => ({
        url: '/item/getlist',
        method: 'GET',
        params: itemID ? { itemID } : undefined,
      }),
      providesTags: ["Item"],
    }),

    getItemLookup: builder.query<ItemDto[], void>({
      query: () => ({
        url: '/item/getlookuplist',
        method: 'GET',
      }),
    }),

    updateItem: builder.mutation<
      { itemID: number; updatedOn: string },
      {
        itemID?: number;
        itemName: string;
        description?: string;
        saleRate: number;
        discountPct: number;
        picture?: string | null;
        updatedOn?: string | null;
      }
    >({
      query: (body) => ({
        url: "/Item",
        method: body.itemID ? "PUT" : "POST",
        body: {
          itemID: body.itemID,
          itemName: body.itemName,
          description: body.description,
          saleRate: body.saleRate,
          discountPct: body.discountPct,
          picture: body.picture ?? null,
          updatedOn: body.updatedOn ?? null,
        },
      }),
      invalidatesTags: ["Item"],
    }),

    insertItem: builder.mutation<
      { itemID: number; updatedOn: string },
      {
        itemName: string;
        description?: string;
        saleRate: number;
        discountPct: number;
        picture?: string | null;
      }
    >({
      query: (body) => ({
        url: "/Item",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Item"],
    }),

    deleteItem: builder.mutation<{ ok: boolean }, number>({
      query: (itemID) => ({
        url: `/Item/${itemID}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Item"],
    }),

    getItemImage: builder.query<string, number>({
      query: (itemID) => ({
        url: `/Item/Picture/${itemID}`,
        method: "GET",
      }),
      transformResponse: (text: string) => text ?? "",
      providesTags: ["Item"],
    }),

    updateItemPicture: builder.mutation<void, { itemID: number; file: File }>({
      query: ({ itemID, file }) => {
        const formData = new FormData();
        formData.append("ItemID", String(itemID));
        formData.append("File", file);

        return {
          url: `/Item/UpdateItemPicture`,
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: ["Item"],
    }),
  }),
});

export const getItemImageUrl = (itemID: number) =>
  `${API_BASE_URL}/Item/Picture/${itemID}`;

export const {
  useGetItemsQuery,
  useGetItemLookupQuery,
  useUpdateItemMutation,
  useDeleteItemMutation,
  useInsertItemMutation,
  useGetItemImageQuery,
  useUpdateItemPictureMutation,
} = itemApi;
