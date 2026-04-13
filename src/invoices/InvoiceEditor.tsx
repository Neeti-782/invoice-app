import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Divider,
  Grid,
  MenuItem,
  OutlinedInput,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useGetItemLookupQuery } from "../api/item";
import type { InvoiceMutationRequest } from "../api/invoice";
import { useGetInvoiceQuery, useUpdateInsertInvoiceMutation } from "../api/invoice";

type LineItem = {
  id: number;
  itemID?: number;
  item: string;
  description: string;
  qty: number;
  rate: number;
  discount: number;
};

const mockItems = [
  "Design Consultation",
  "Software License",
  "Maintenance",
  "Training Session",
];

const currencySymbol = "₹";

const formatCurrency = (value: number) =>
  `${currencySymbol}${value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatPercent = (value: number) =>
  value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const InvoiceEditor: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const invoiceIDParam = searchParams.get("invoiceID");
  const invoiceID = invoiceIDParam ? Number(invoiceIDParam) : undefined;

  const { data: invoiceData } = useGetInvoiceQuery(invoiceID ?? 0, {
    skip: invoiceID == null,
  });
  const { data: itemLookup = [] } = useGetItemLookupQuery();

  const [updateInsertInvoice] = useUpdateInsertInvoiceMutation();
  const [invoiceNo, setInvoiceNo] = useState(invoiceData?.invoiceNumber ?? "");
  const [invoiceDate, setInvoiceDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [customerName, setCustomerName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [taxPercent, setTaxPercent] = useState<number>(0);
  const [lines, setLines] = useState<LineItem[]>([
    { id: 1, item: "", description: "", qty: 1, rate: 0, discount: 0 },
  ]);

  const totals = useMemo(() => {
    const subTotal = lines.reduce(
      (acc, l) => acc + l.qty * l.rate * (1 - l.discount / 100 || 1),
      0
    );
    const taxAmount = subTotal * (taxPercent / 100);
    const total = subTotal + taxAmount;
    return { subTotal, taxPercent, taxAmount, total };
  }, [lines, taxPercent]);

  const updateLine = (id: number, patch: Partial<LineItem>) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const addRow = () => {
    setLines((prev) => [
      ...prev,
      {
        id: prev.length ? Math.max(...prev.map((p) => p.id)) + 1 : 1,
        item: "",
        description: "",
        qty: 1,
        rate: 0,
        discount: 0,
      },
    ]);
  };

  const copyRow = () => {
    setLines((prev) => {
      if (!prev.length) return prev;
      const last = prev[prev.length - 1];
      return [...prev, { ...last, id: Math.max(...prev.map((p) => p.id)) + 1 }];
    });
  };

  const deleteRow = () => {
    setLines((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  useEffect(() => {
    if (!invoiceData) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInvoiceNo(invoiceData.invoiceNumber ?? "");
    setInvoiceDate(invoiceData.date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10));
    setCustomerName(invoiceData.customerName ?? "");
    setAddress(invoiceData.address ?? "");
    setCity(invoiceData.city ?? "");
    setNotes(invoiceData.notes ?? "");
    setTaxPercent(invoiceData.taxPercent ?? 0);

    setLines(
      (invoiceData.lines ?? []).map((line, index) => ({
        id: index + 1,
        itemID: line.itemID,
        item:
          itemLookup.find((item) => item.itemID === line.itemID)?.itemName ||
          "",
        description: line.description,
        qty: line.quantity,
        rate: line.rate,
        discount: line.discountPct,
      }))
    );
  }, [invoiceData, itemLookup]);

  const itemOptions = (
    itemLookup.length > 0
      ? itemLookup.map((item) => ({
          itemID: item.itemID,
          itemName: item.itemName ?? "",
        }))
      : mockItems.map((name, index) => ({ itemID: index + 1, itemName: name }))
  ) as { itemID: number; itemName: string }[];

  const handleSave = async () => {
    const invoiceNoNumber = parseInt(invoiceNo, 10);
    if (Number.isNaN(invoiceNoNumber)) {
      console.error("Invoice number must be a valid integer");
      return;
    }

    try {
      const payload: InvoiceMutationRequest = {
        invoiceNo: invoiceNoNumber,
        invoiceDate,
        customerName,
        address: address || null,
        city: city || null,
        taxPercentage: taxPercent,
        notes: notes || null,
        lines: lines.map((l, index) => ({
          rowNo: index + 1,
          itemID: l.itemID ?? 0,
          description: l.description,
          quantity: l.qty,
          rate: l.rate,
          discountPct: l.discount,
        })),
      };

      if (invoiceID != null) {
        payload.invoiceID = invoiceID;
        if (invoiceData?.updatedOn) {
          payload.updatedOn = invoiceData.updatedOn;
        }
      }

      await updateInsertInvoice(payload).unwrap();
      navigate("/invoices");
    } catch (error) {
      console.error("Error saving invoice:", error);
    }
  };

  const title = invoiceID ? "Edit Invoice" : "New Invoice";

  const thSx = {
    fontWeight: 700,
    color: "#6b7280",
    py: 1.5,
    px: 1.5,
  };

  const tdSx = {
    py: 1.25,
    px: 1.5,
  };

  const inputSx = {
    minWidth: { xs: 120, sm: "auto" },
  };

  const numberSx = {
    width: { xs: 80, sm: "auto" },
  };

  return (
    <Box
      sx={{
        maxWidth: 1280,
        mx: "auto",
        p: { xs: 2, md: 3 },
        bgcolor: "#f3f4f6",
        minHeight: "calc(100vh - 64px)",
      }}
    >
      <Stack
        sx={{
          direction: "row",
          alignItems: "end",
          spacing: 2,
          mb: 3,
          flexWrap: "wrap",
        }}
      >
        <Stack
          sx={{
            direction: "row",
            alignItems: "center",
            spacing: 1,
            flex: 1,
            minWidth: 0,
          }}
        >
          <Typography
            component="h1"
            sx={{
              fontSize: 22,
              fontWeight: 700,
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {title}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
          <Button
            onClick={() => navigate("/invoices")}
            sx={{ color: "#525252", textTransform: "none" }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSave}
            sx={{
              backgroundColor: "#171717",
              color: "#fff",
              textTransform: "none",
              px: 2.5,
              height: 40,
              borderRadius: 2,
            }}
          >
            Save
          </Button>
        </Stack>
      </Stack>

      <Paper
        variant="outlined"
        sx={{
          p: 3.5,
          mb: 3,
          borderColor: "#ebebeb",
          background: "#fff",
          borderRadius: 3,
          boxShadow: "0 1px 4px rgba(15, 23, 42, 0.06)",
        }}
      >
        <Box
          sx={{
            borderRadius: 3,
            backgroundColor: "#ffffff",
          }}
        >
          <Typography
            sx={{
              fontSize: 15,
              fontWeight: 400,
              textTransform: "uppercase",
              letterSpacing: 0.5,
              mb: 3,
              color: "#171717",
              textAlign: "start",
            }}
          >
            Invoice Details
          </Typography>

          <Grid
            container
            spacing={4}
            columns={12}
            sx={{ alignItems: "stretch" }}
          >
            <Grid
              sx={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                minWidth: 0,
                width: "100%",
                xs: 12,
                md: 6,
              }}
            >
              <Stack spacing={2}>
                <Box>
                  <Typography
                    sx={{
                      fontSize: 13,
                      mb: 0.5,
                      color: "#404040",
                      textAlign: "start",
                    }}
                  >
                    Invoice No
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="INV-001"
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                  />
                  <Typography
                    sx={{
                      fontSize: 11,
                      mt: 0.75,
                      color: "#9ca3af",
                      textAlign: "start",
                    }}
                  >
                    Auto next available number
                  </Typography>
                </Box>

                <Box>
                  <Typography
                    sx={{
                      fontSize: 12.5,
                      mb: 0.75,
                      color: "#4b5563",
                      textAlign: "left",
                    }}
                  >
                    Customer Name *
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Enter customer name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </Box>

                <Box>
                  <Typography
                    sx={{
                      fontSize: 12.5,
                      mb: 0.75,
                      color: "#4b5563",
                      textAlign: "left",
                    }}
                  >
                    Address
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    multiline
                    minRows={3}
                    placeholder="Enter address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </Box>
              </Stack>
            </Grid>

            <Grid
              sx={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                minWidth: 0,
                width: "100%",
                xs: 12,
                md: 6,
              }}
            >
              <Stack spacing={2}>
                <Box>
                  <Typography
                    sx={{
                      fontSize: 12.5,
                      mb: 0.75,
                      color: "#4b5563",
                      textAlign: "left",
                    }}
                  >
                    Invoice Date *
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Box>

                <Box>
                  <Typography
                    sx={{
                      fontSize: 12.5,
                      mb: 0.75,
                      color: "#4b5563",
                      textAlign: "left",
                    }}
                  >
                    City
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Enter city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </Box>

                <Box>
                  <Typography
                    sx={{
                      fontSize: 12.5,
                      mb: 0.75,
                      color: "#4b5563",
                      textAlign: "left",
                    }}
                  >
                    Notes
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    multiline
                    minRows={3}
                    placeholder="Additional notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </Box>
              </Stack>
            </Grid>
          </Grid>
        </Box>
      </Paper>

      <Paper
        variant="outlined"
        sx={{
          p: 3.5,
          mb: 3,
          borderColor: "#e5e7eb",
          background: "#fff",
          borderRadius: 3,
          boxShadow: "0 1px 4px rgba(15, 23, 42, 0.06)",
        }}
      >
        <Stack
          sx={{
            direction: { xs: "column", sm: "row" },
            justifyContent: "space-between",
            alignItems: "end",
            mb: 2,
            spacing: 2,
          }}
        >
          <Typography
            sx={{
              fontSize: 15,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: 0.5,
              color: "#111827",
            }}
          >
            Line items
          </Typography>

          <Stack
            direction="row"
            spacing={1}
            sx={{
              flexWrap: "wrap",
              gap: 1,
            }}
          >
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={addRow}
              sx={{
                textTransform: "none",
                borderRadius: 2,
                minWidth: 100,
                color: "#000000",
                borderColor: "#d1d5db",
              }}
            >
              Add row
            </Button>

            <Button
              size="small"
              variant="outlined"
              startIcon={<ContentCopyOutlinedIcon />}
              onClick={copyRow}
              sx={{
                textTransform: "none",
                borderRadius: 2,
                minWidth: 90,
                color: "#000000",
                borderColor: "#d1d5db",
              }}
            >
              Copy
            </Button>

            <Button
              size="small"
              variant="outlined"
              onClick={deleteRow}
              sx={{
                textTransform: "none",
                borderRadius: 2,
                minWidth: 90,
                color: "#000000",
                borderColor: "#d1d5db",
              }}
            >
              Delete
            </Button>
          </Stack>
        </Stack>

        <TableContainer
          sx={{
            border: "1px solid #e5e7eb",
            borderRadius: 2,
            overflowX: "auto",
          }}
        >
          <Table
            size="small"
            sx={{
              minWidth: 700,
            }}
          >
            <TableHead sx={{ backgroundColor: "#fafafa" }}>
              <TableRow>
                <TableCell sx={thSx}>S.No</TableCell>
                <TableCell sx={thSx}>Item *</TableCell>
                <TableCell sx={thSx}>Description</TableCell>
                <TableCell align="right" sx={{ ...thSx, width: 95 }}>
                  Qty *
                </TableCell>
                <TableCell align="right" sx={{ ...thSx, width: 110 }}>
                  Rate *
                </TableCell>
                <TableCell align="right" sx={{ ...thSx, width: 110 }}>
                  Disc %
                </TableCell>
                <TableCell align="right" sx={{ ...thSx, width: 110 }}>
                  Amount
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {lines.map((line, idx) => {
                const amount =
                  line.qty * line.rate * (1 - line.discount / 100 || 1);

                return (
                  <TableRow key={line.id}>
                    <TableCell sx={tdSx}>{idx + 1}</TableCell>

                    <TableCell sx={tdSx}>
                      <TextField
                        select
                        size="small"
                        fullWidth
                        sx={inputSx}
                        value={line.itemID ?? ""}
                        onChange={(e) => {
                          const itemID = Number(e.target.value);
                          const selected = itemOptions.find(
                            (option) => option.itemID === itemID
                          );
                          updateLine(line.id, {
                            itemID,
                            item: selected?.itemName ?? "",
                          });
                        }}
                      >
                        <MenuItem value="">
                          <em>Select item…</em>
                        </MenuItem>
                        {itemOptions.map((option) => (
                          <MenuItem key={option.itemID} value={option.itemID}>
                            {option.itemName}
                          </MenuItem>
                        ))}
                      </TextField>
                    </TableCell>

                    <TableCell sx={tdSx}>
                      <TextField
                        placeholder="Description"
                        fullWidth
                        size="small"
                        sx={inputSx}
                        value={line.description}
                        onChange={(e) =>
                          updateLine(line.id, {
                            description: e.target.value,
                          })
                        }
                      />
                    </TableCell>

                    <TableCell align="right" sx={tdSx}>
                      <TextField
                        type="number"
                        size="small"
                        sx={numberSx}
                        value={line.qty}
                        onChange={(e) =>
                          updateLine(line.id, {
                            qty: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </TableCell>

                    <TableCell align="right" sx={tdSx}>
                      <TextField
                        type="number"
                        size="small"
                        sx={numberSx}
                        value={line.rate}
                        onChange={(e) =>
                          updateLine(line.id, {
                            rate: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </TableCell>

                    <TableCell align="right" sx={tdSx}>
                      <TextField
                        type="number"
                        size="small"
                        sx={numberSx}
                        value={line.discount}
                        onChange={(e) =>
                          updateLine(line.id, {
                            discount: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </TableCell>

                    <TableCell align="right" sx={tdSx}>
                      <Typography sx={{ fontWeight: 600 }}>
                        {formatCurrency(amount)}
                      </Typography>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        <Box
          sx={{
            mt: 2,
            px: { xs: 2, sm: 3 },
            py: 1.75,
            bgcolor: "#f8fafc",
            borderRadius: 2,
            display: "flex",
            justifyContent: "flex-end",
            gap: 1,
            flexWrap: "wrap",
          }}
        >
          <Typography color="text.secondary" sx={{ fontSize: 14 }}>
            Subtotal:
          </Typography>
          <Typography sx={{ fontWeight: 700, fontSize: 15 }}>
            {formatCurrency(totals.subTotal)}
          </Typography>
        </Box>
      </Paper>

      <Paper
        variant="outlined"
        sx={{
          p: 3.5,
          borderColor: "#e5e7eb",
          background: "#fff",
          borderRadius: 3,
          boxShadow: "0 1px 4px rgba(15, 23, 42, 0.06)",
        }}
      >
        <Typography
          sx={{
            fontSize: 15,
            fontWeight: 400,
            textTransform: "uppercase",
            letterSpacing: 0.5,
            mb: 2,
            color: "#",
            textAlign: "start",
          }}
        >
          Invoice totals
        </Typography>
        <Grid container>
          <Grid sx={{ ml: "auto", xs: 12, md: 6 }}>
            <Stack spacing={2}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Typography color="text.secondary">Sub total</Typography>

                <Box
                  sx={{
                    bgcolor: "#f3f4f6",
                    px: 2,
                    py: 1,
                    borderRadius: 1,
                    minWidth: 100,
                    textAlign: "right",
                  }}
                >
                  {formatCurrency(totals.subTotal)}
                </Box>
              </Box>

              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 2,
                }}
              >
                <Typography color="text.secondary">Tax</Typography>

                <Stack direction="row" sx={{ gap: 1 }}>
                  <OutlinedInput
                    size="small"
                    value={formatPercent(taxPercent)}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value);
                      setTaxPercent(Number.isNaN(value) ? 0 : value);
                    }}
                    sx={{ width: 100 }}
                    inputProps={{
                      inputMode: "decimal",
                      min: 0,
                      max: 100,
                      step: "0.01",
                    }}
                    endAdornment={<Typography sx={{ ml: 0.5 }}>%</Typography>}
                  />
                  <OutlinedInput
                    size="small"
                    value={formatCurrency(totals.taxAmount)}
                    sx={{ width: 100 }}
                    startAdornment={<Typography sx={{ mr: 0.5 }} />}
                  />
                </Stack>
              </Stack>

              <Divider />

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  p: 3,
                  bgcolor: "#f8fafc",
                  borderRadius: 2,
                }}
              >
                <Typography sx={{ fontWeight: 400 }}>
                  Invoice amount:{" "}
                </Typography>
                <Typography sx={{ fontWeight: 400, fontSize: 16, px: 2 }}>
                  {formatCurrency(totals.total)}
                </Typography>
              </Box>
            </Stack>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
};

export default InvoiceEditor;
