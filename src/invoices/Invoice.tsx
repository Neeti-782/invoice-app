import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  OutlinedInput,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import ViewColumnOutlinedIcon from "@mui/icons-material/ViewColumnOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import { useNavigate } from "react-router-dom";
import { DeleteOutlineRounded } from "@mui/icons-material";
import {
  deriveInvoiceMetrics,
  useDeleteInvoiceMutation,
  useGetInvoicesQuery,
  useGetInvoiceTrend12mQuery,
  useGetTopItemsQuery,
} from "../api/invoice";
import type { InvoiceResponse } from "../api/invoice";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { SerializedError } from "@reduxjs/toolkit";
import { LineTrendChart, TopItemsPieChart } from "../components/SimpleCharts";
import { getDateRange, type RangePreset } from "../utils/dateRange";
import { convertToCSV } from "../utils/generateFile";

type InvoiceRow = {
  id?: number;
  key: string;
  no: string;
  date: string;
  customer: string;
  items: number;
  subtotal: number;
  taxPercent: number;
};

type QueryError = FetchBaseQueryError | SerializedError | undefined;

const FilterChip = ({
  label,
  active,
  onClick,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
}) => (
  <Chip
    label={label}
    onClick={onClick}
    variant={active ? "filled" : "outlined"}
    size="small"
    sx={{
      borderRadius: "16px",
      backgroundColor: active ? "#1f1f1f" : "#fff",
      color: active ? "#fff" : "#4b5563",
      borderColor: active ? "#1f1f1f" : "#e5e7eb",
      height: 28,
      px: 1.5,
      fontWeight: 500,
      fontSize: 13,
      boxShadow: active ? "0 1px 2px rgba(0,0,0,0.18)" : "none",
      "&:hover": {
        backgroundColor: active ? "#111827" : "#f5f5f5",
      },
    }}
  />
);

const Invoice: React.FC = () => {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [preset, setPreset] = useState<RangePreset>("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const navigate = useNavigate();

  const range = useMemo(
    () => getDateRange(preset, customFrom || undefined, customTo || undefined),
    [preset, customFrom, customTo]
  );

  const rangeArg = useMemo(
    () => ({ from: range.from, to: range.to }),
    [range.from, range.to]
  );

  const { data: invoiceList, error: invoiceError } =
    useGetInvoicesQuery(rangeArg);
  const { data: trend12m = [] } = useGetInvoiceTrend12mQuery();
  const { data: topItems = [] } = useGetTopItemsQuery(rangeArg);
  const [deleteInvoice] = useDeleteInvoiceMutation();

  const isFetchBaseQueryError = (
    error: unknown
  ): error is FetchBaseQueryError =>
    typeof error === "object" && error !== null && "status" in error;

  const hasUnauthorized =
    isFetchBaseQueryError(invoiceError) && invoiceError.status === 401;

  const serverError = (
    invoiceError &&
    (!isFetchBaseQueryError(invoiceError) || invoiceError.status !== 401)
      ? invoiceError
      : undefined
  ) as QueryError;

  useEffect(() => {
    if (hasUnauthorized) {
      navigate("/login", { replace: true });
    }
  }, [hasUnauthorized, navigate]);

  const parseValidationErrors = (data: unknown): string | null => {
    if (typeof data === "string") return data;
    if (typeof data !== "object" || data === null) return null;

    const casted = data as Record<string, unknown>;
    if (typeof casted.title === "string") {
      return casted.title;
    }

    if (typeof casted.message === "string") {
      return casted.message;
    }

    if (typeof casted.errors === "object" && casted.errors !== null) {
      const entries = Object.entries(casted.errors as Record<string, unknown>);
      const messages = entries.flatMap(([key, value]) => {
        if (Array.isArray(value)) {
          return value
            .filter((item): item is string => typeof item === "string")
            .map((msg) => `${key}: ${msg}`);
        }
        if (typeof value === "string") {
          return [`${key}: ${value}`];
        }
        return [];
      });
      if (messages.length > 0) return messages.join(" ");
    }
    return null;
  };

  const getErrorMessage = (error: QueryError): string => {
    if (!error) return "";
    if (typeof error === "string") return error;
    if ("data" in error && error.data) {
      const parsed = parseValidationErrors(error.data);
      if (parsed) return parsed;
    }
    if ("error" in error && typeof error.error === "string") return error.error;
    return "Server failed. Please try again.";
  };

  const errorMessage = getErrorMessage(serverError);

  const convertInvoiceResponse = useCallback(
    (inv: InvoiceResponse): InvoiceRow => ({
      id: inv.invoiceID,
      key: `${inv.invoiceID ?? inv.invoiceNumber}-${inv.date}`,
      no: inv.invoiceNumber,
      date: new Date(inv.date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      customer: inv.customerName,
      items: inv.totalItems ?? 0,
      subtotal: inv.subTotal,
      taxPercent: inv.taxPercent,
    }),
    []
  );

  const invoices: InvoiceRow[] = useMemo(
    () => (invoiceList ? invoiceList.map(convertInvoiceResponse) : []),
    [invoiceList, convertInvoiceResponse]
  );

  const displayedMetrics = useMemo(
    () => deriveInvoiceMetrics(invoiceList ?? []),
    [invoiceList]
  );

  const pieData = useMemo(
    () =>
      topItems.map((r) => ({
        itemName: r.itemName,
        amountSum: r.amountSum,
      })),
    [topItems]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return invoices;

    return invoices.filter(
      (inv) =>
        inv.no.toLowerCase().includes(q) ||
        inv.customer.toLowerCase().includes(q)
    );
  }, [query, invoices]);

  const rows = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage]
  );

  const handleChangePage = (_: unknown, newPage: number) => setPage(newPage);
  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const selectPreset = (p: RangePreset) => {
    setPreset(p);
    setPage(0);
    if (p === "custom" && !customFrom) {
      const m = getDateRange("month");
      setCustomFrom(m.from);
      setCustomTo(m.to);
    }
  };

  const handleExport = () => {
  const csv = convertToCSV(rows);

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "items.csv";

  link.click();
  URL.revokeObjectURL(url);
};

  return (
    <Box
      sx={{
        p: { xs: 2, md: 3 },
        bgcolor: "#f8f8f8",
        minHeight: "calc(100vh - 64px)",
      }}
    >
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        sx={{
          mb: 1.5,
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", md: "center" },
        }}
      >
        <Box sx={{ width: "100%" }}>
          <Typography
            component="h1"
            sx={{
              fontSize: 20,
              fontWeight: 400,
              color: "#262626",
              textAlign: { xs: "center", md: "left" },
            }}
          >
            Invoices
          </Typography>
        </Box>

        <Stack
          sx={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 1,
            justifyContent: { xs: "flex-start", md: "flex-end" },
            width: "100%",
          }}
        >
          <FilterChip
            label="Today"
            active={preset === "today"}
            onClick={() => selectPreset("today")}
          />
          <FilterChip
            label="Week"
            active={preset === "week"}
            onClick={() => selectPreset("week")}
          />
          <FilterChip
            label="Month"
            active={preset === "month"}
            onClick={() => selectPreset("month")}
          />
          <FilterChip
            label="Year"
            active={preset === "year"}
            onClick={() => selectPreset("year")}
          />
          <FilterChip
            label="Custom"
            active={preset === "custom"}
            onClick={() => selectPreset("custom")}
          />
        </Stack>
      </Stack>

      {preset === "custom" && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            border: "1px solid #e6e6e6",
            borderRadius: 1.5,
            display: "flex",
            flexWrap: "wrap",
            gap: 2,
            alignItems: "center",
          }}
        >
          <Typography component="label" sx={{ fontSize: 13 }}>
            From{" "}
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              style={{
                marginLeft: 8,
                padding: 8,
                borderRadius: 8,
                border: "1px solid #d1d5db",
              }}
            />
          </Typography>
          <Typography component="label" sx={{ fontSize: 13 }}>
            To{" "}
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              style={{
                marginLeft: 8,
                padding: 8,
                borderRadius: 8,
                border: "1px solid #d1d5db",
              }}
            />
          </Typography>
        </Paper>
      )}

      {errorMessage && (
        <Box
          sx={{
            mb: 2,
            p: 2,
            borderRadius: 2,
            bgcolor: "#fff1f2",
            border: "1px solid #fecaca",
          }}
        >
          <Typography sx={{ color: "#b91c1c", fontWeight: 600 }}>
            {errorMessage}
          </Typography>
        </Box>
      )}

      <Paper
        elevation={0}
        sx={{
          p: 2,
          border: "1px solid #e6e6e6",
          backgroundColor: "#fff",
          borderRadius: 1.5,
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              md: "repeat(4, minmax(0, 1fr))",
            },
            gap: 2,
            mb: 3,
          }}
        >
          <Paper
            variant="outlined"
            sx={{
              p: 2.25,
              minHeight: 132,
              borderColor: "#e5e7eb",
              background: "#fff",
              borderRadius: 2,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography sx={{ fontSize: 28, fontWeight: 700, lineHeight: 1 }}>
                {displayedMetrics.count}
              </Typography>
              <Typography sx={{ color: "#4b5563", fontSize: 13, mt: 0.5 }}>
                # Invoices
              </Typography>
            </Box>
            <Typography sx={{ color: "#9ca3af", fontSize: 12 }}>
              {range.label}
            </Typography>
          </Paper>

          <Paper
            variant="outlined"
            sx={{
              p: 2.25,
              minHeight: 132,
              borderColor: "#e5e7eb",
              background: "#fff",
              borderRadius: 2,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography sx={{ fontSize: 28, fontWeight: 700, lineHeight: 1 }}>
                $
                {displayedMetrics.total.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </Typography>
              <Typography sx={{ color: "#4b5563", fontSize: 13, mt: 0.5 }}>
                Total amount
              </Typography>
            </Box>
            <Typography sx={{ color: "#9ca3af", fontSize: 12 }}>
              {range.label}
            </Typography>
          </Paper>

          <Paper
            variant="outlined"
            sx={{
              p: 2.25,
              minHeight: 132,
              borderColor: "#e5e7eb",
              background: "#fff",
              borderRadius: 2,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Typography sx={{ color: "#6b7280", fontSize: 12, mb: 0.5 }}>
              Last 12 months
            </Typography>
            <LineTrendChart data={trend12m} height={90} />
          </Paper>

          <Paper
            variant="outlined"
            sx={{
              p: 2.25,
              minHeight: 132,
              borderColor: "#e5e7eb",
              background: "#fff",
              borderRadius: 2,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Typography sx={{ color: "#6b7280", fontSize: 12, mb: 0.5 }}>
              Top items
            </Typography>
            <TopItemsPieChart data={pieData} size={90} />
          </Paper>
        </Box>

        <Stack
          direction={{ xs: "column", md: "row" }}
          sx={{
            alignItems: { xs: "stretch", md: "center" },
            justifyContent: "space-between",
            gap: 2,
            mb: 3,
          }}
        >
          <OutlinedInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search invoice no, customer…"
            startAdornment={
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            }
            sx={{
              width: { xs: "100%", md: 340 },
              background: "#fff",
              borderRadius: 1.5,
              height: 40,
              px: 1,
              "& .MuiOutlinedInput-notchedOutline": {
                borderColor: "#d1d5db",
              },
              "& .MuiInputBase-input": {
                fontSize: 14,
                py: 0,
              },
            }}
          />

          <Stack
            sx={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 1,
              justifyContent: "flex-end",
            }}
          >
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              sx={{
                backgroundColor: "#1f1f1f",
                "&:hover": { backgroundColor: "#111827" },
                textTransform: "none",
                height: 40,
                px: 2.25,
              }}
              onClick={() => navigate("/invoice/editor")}
            >
              New invoice
            </Button>
            <Button
              variant="outlined"
              startIcon={<FileDownloadOutlinedIcon />}
              sx={{
                color: "#000000",
                borderColor: "#D4D4D4",
                textTransform: "none",
                height: 40,
                px: 2.25,
              }}
              onClick={handleExport}
            >
              Export
            </Button>
            <Button
              variant="outlined"
              startIcon={<ViewColumnOutlinedIcon />}
              sx={{
                color: "#374151",
                borderColor: "#d1d5db",
                textTransform: "none",
                height: 40,
                px: 2.25,
              }}
            >
              Columns
            </Button>
          </Stack>
        </Stack>

        <TableContainer
          sx={{
            border: "1px solid #e5e7eb",
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          <Table>
            <TableHead sx={{ backgroundColor: "#f8fafc" }}>
              <TableRow>
                {[
                  "Invoice No",
                  "Date",
                  "Customer",
                  "Items",
                  "Sub Total",
                  "Tax %",
                  "Tax Amt",
                  "Total",
                  "Actions",
                ].map((label) => (
                  <TableCell
                    key={label}
                    align={
                      label === "Actions" ||
                      label === "Items" ||
                      label === "Sub Total" ||
                      label === "Tax %" ||
                      label === "Tax Amt" ||
                      label === "Total"
                        ? "right"
                        : "left"
                    }
                    sx={{
                      fontWeight: 700,
                      fontSize: 13,
                      color: "#6b7280",
                      borderBottom: "1px solid #e5e7eb",
                      py: 2,
                    }}
                  >
                    {label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {rows.map((inv) => {
                const taxAmt = inv.subtotal * (inv.taxPercent / 100);
                const total = inv.subtotal + taxAmt;
                return (
                  <TableRow
                    key={inv.key}
                    hover
                    sx={{ borderBottom: "1px solid #f1f5f9" }}
                  >
                    <TableCell sx={{ fontWeight: 600, py: 1.75 }}>
                      {inv.no}
                    </TableCell>
                    <TableCell sx={{ py: 1.75 }}>{inv.date}</TableCell>
                    <TableCell sx={{ py: 1.75 }}>{inv.customer}</TableCell>
                    <TableCell align="right" sx={{ py: 1.75 }}>
                      {inv.items}
                    </TableCell>
                    <TableCell align="right" sx={{ py: 1.75 }}>
                      $
                      {inv.subtotal.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell align="right" sx={{ py: 1.75 }}>
                      {inv.taxPercent.toFixed(2)}
                    </TableCell>
                    <TableCell align="right" sx={{ py: 1.75 }}>
                      $
                      {taxAmt.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell align="right" sx={{ py: 1.75 }}>
                      <Typography sx={{ fontWeight: 700 }}>
                        $
                        {total.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </Typography>
                    </TableCell>
                    <TableCell align="center" sx={{ py: 1.75 }}>
                      <Stack
                        sx={{
                          direction: "row",
                          justifyContent: "center",
                          alignItems: "center",
                          gap: 1,
                        }}
                      >
                        <IconButton
                          size="small"
                          sx={{ border: "1px solid #e5e7eb", color: "#374151" }}
                          onClick={() =>
                            inv.id != null &&
                            navigate(
                              `/invoice/editor?invoiceID=${encodeURIComponent(
                                String(inv.id)
                              )}`
                            )
                          }
                          aria-label="Edit"
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          sx={{ border: "1px solid #e5e7eb", color: "#374151" }}
                          aria-label="Print"
                          onClick={() =>
                            window.open(
                              `${
                                window.location.origin
                              }/invoice/print?invoiceNo=${encodeURIComponent(
                                inv.no
                              )}`,
                              "_blank",
                              "noopener,noreferrer"
                            )
                          }
                        >
                          <PrintOutlinedIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          sx={{ border: "1px solid #fca5a5" }}
                          aria-label="Delete"
                          onClick={async () => {
                            if (!inv.id) return;
                            const confirmed = window.confirm(
                              "Are you sure you want to delete this invoice?"
                            );
                            if (!confirmed) return;

                            try {
                              await deleteInvoice(inv.id).unwrap();
                            } catch (error) {
                              console.error("Delete invoice failed:", error);
                            }
                          }}
                        >
                          <DeleteOutlineRounded fontSize="small" />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9}>
                    <Typography
                      sx={{
                        textAlign: "center",
                        py: 4,
                        color: "text.secondary",
                      }}
                    >
                      No invoices found.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Stack
          sx={{
            flexDirection: { xs: "column", md: "row" },
            alignItems: "center",
            justifyContent: "space-between",
            mt: 2,
          }}
        >
          <TablePagination
            component="div"
            count={filtered.length}
            page={page}
            onPageChange={handleChangePage}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[5, 10, 25]}
            labelRowsPerPage="Rows per page:"
            sx={{
              ".MuiTablePagination-toolbar": {
                paddingLeft: 0,
                paddingRight: 0,
              },
            }}
          />
          <Typography
            variant="body2"
            sx={{ color: "text.secondary", mt: { xs: 1, md: 0 } }}
          >
            {`${page * rowsPerPage + 1}-${Math.min(
              (page + 1) * rowsPerPage,
              filtered.length
            )} of ${filtered.length || 0}`}
          </Typography>
        </Stack>
      </Paper>
    </Box>
  );
};

export default Invoice;
