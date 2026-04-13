import React, { useMemo, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
  OutlinedInput,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import ViewModuleOutlinedIcon from "@mui/icons-material/ViewModuleOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";

import ItemDialog from "./ItemDialog";
import type { ItemDto } from "../api/item";
import {
  useDeleteItemMutation,
  useGetItemImageQuery,
  useGetItemsQuery,
  useInsertItemMutation,
  useUpdateItemMutation,
  useUpdateItemPictureMutation,
  getItemImageUrl,
} from "../api/item";
import { toast } from "react-toastify";
import { convertToCSV } from "../utils/generateFile";

type Item = {
  id: number;
  name: string;
  description: string;
  rate: number;
  discount: number;
  picture?: string;
  updatedOn?: string;
};

const ItemPicture: React.FC<{ itemID: number; picture?: string }> = ({
  itemID,
  picture,
}) => {
  const { data } = useGetItemImageQuery(itemID);

  const src = data ?? (picture?.startsWith("http") || picture?.startsWith("data:") || picture?.startsWith("blob:")
    ? picture
    : picture
      ? getItemImageUrl(itemID)
      : undefined);

  return (
    <Avatar
      variant="rounded"
      src={src}
      sx={{
        width: 52,
        height: 52,
        bgcolor: "#f8fafc",
        color: "#9ca3af",
      }}
    >
      <ImageOutlinedIcon fontSize="small" />
    </Avatar>
  );
};

const ItemMaster: React.FC = () => {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItemID, setEditingItemID] = useState<number | null>(null);
  const { data: itemList = [] } = useGetItemsQuery();
  const [deleteItemApi] = useDeleteItemMutation();
  const [insertItemApi] = useInsertItemMutation();
  const [updateItemApi] = useUpdateItemMutation();
  const [updateItemPicture] = useUpdateItemPictureMutation();
  
  const items: Item[] = useMemo(() => {
    if (!itemList) return [];

    return itemList.map((item: ItemDto) => ({
      id: item.itemID,
      name: item.itemName ?? "",
      description: item.description ?? "",
      rate: item.saleRate ?? 0,
      discount: item.discountPct ?? 0,
      picture: item.picture,
      updatedOn: item.updatedOn,
    }));
  }, [itemList]);

  const selectedItem = editingItemID
    ? items.find((item) => item.id === editingItemID)
    : undefined;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;

    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [query, items]);

  const paged = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage]
  );

  const handleChangePage = (_: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleDeleteItem = async (id: number) => {
    try {
      await deleteItemApi(id).unwrap();
    } catch {
      toast.error("Delete failed");
    }
  };

  const handleOpenNewItem = () => {
    setEditingItemID(null);
    setDialogOpen(true);
  };

  const handleEditItem = (id: number) => {
    setEditingItemID(id);
    setDialogOpen(true);
  };

  const handleSave = async (payload: {
    name: string;
    description: string;
    rate: number;
    discount: number;
    picture?: File | null;
  }) => {
    const body = {
      itemID: editingItemID ?? undefined,
      itemName: payload.name,
      description: payload.description || "",
      saleRate: payload.rate,
      discountPct: payload.discount,
      picture: null,
      updatedOn: selectedItem?.updatedOn ?? null,
    };

    try {
      let itemId = editingItemID;

      if (editingItemID) {
        await updateItemApi(body).unwrap();
      } else {
        const result = await insertItemApi({
          itemName: payload.name,
          description: payload.description || "",
          saleRate: payload.rate,
          discountPct: payload.discount,
          picture: null,
        }).unwrap();

        itemId = result.itemID;
      }

      if (payload.picture && itemId) {
        await updateItemPicture({ itemID: itemId, file: payload.picture }).unwrap();
      }

      setDialogOpen(false);
      setEditingItemID(null);
    } catch {
      toast.error("Save failed");
    }
  };

    const handleExport = () => {
    const csv = convertToCSV(paged);
  
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  
    const url = URL.createObjectURL(blob);
  
    const link = document.createElement("a");
    link.href = url;
    link.download = "items.csv";
  
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Box
        sx={{
          p: { xs: 2, md: 4 },
          bgcolor: "#f8f8f8",
          minHeight: "calc(100vh - 64px)",
          justifyContent: "start",
          textAlign: "left",
        }}
      >
        <Box sx={{ mb: 3 }}>
          <Typography
            variant="h4"
            sx={{ fontWeight: 700, mb: 0.5, color: "#171717" }}
          >
            Items
          </Typography>
          <Typography sx={{ fontSize: 14, color: "#171717" }}>
            Manage your product and service catalog.
          </Typography>
        </Box>

        <Paper
          elevation={0}
          sx={{
            mb: 2,
            p: { xs: 2, md: 3 },
            bgcolor: "#fff",
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              alignItems: { xs: "stretch", md: "center" },
              justifyContent: "space-between",
              gap: 2,
              borderTop: "1px solid #e5e7eb",
              borderBottom: "1px solid #e5e7eb",
              py: 2,
            }}
          >
            <OutlinedInput
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search items..."
              startAdornment={
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              }
              sx={{
                width: { xs: "100%", md: 300 },
                backgroundColor: "#f8fafc",
                borderRadius: 2,
                height: 42,
                px: 1,
                "& .MuiOutlinedInput-notchedOutline": {
                  borderColor: "#d1d5db",
                },
              }}
            />

            <Box
              sx={{
                display: "flex",
                justifyContent: { xs: "flex-start", md: "flex-end" },
                flexWrap: "wrap",
                gap: 1,
                width: { xs: "100%", md: "auto" },
              }}
            >
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleOpenNewItem}
                sx={{
                  textTransform: "none",
                  borderRadius: 2,
                  px: 2,
                  bgcolor: "#111827",
                  "&:hover": { bgcolor: "#000" },
                }}
              >
                Add New Item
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

              <IconButton
                sx={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 2,
                }}
              >
                <ViewModuleOutlinedIcon />
              </IconButton>
            </Box>
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            borderRadius: 3,
            border: "1px solid #e2e8f0",
            overflow: "hidden",
          }}
        >
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: "#f8fafc" }}>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    Picture
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    Item Name
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    Description
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: 600, color: "#475569" }}
                  >
                    Rate
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: 600, color: "#475569" }}
                  >
                    Discount
                  </TableCell>
                  <TableCell
                    align="center"
                    sx={{ fontWeight: 600, color: "#475569" }}
                  >
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {paged.map((item) => (
                  <TableRow
                    key={item.id}
                    hover
                    sx={{
                      "&:last-child td": { borderBottom: 0 },
                      "& td": { py: 2, borderBottom: "1px solid #edf2f7" },
                    }}
                  >
                    <TableCell sx={{ width: 88 }}>
                      <ItemPicture itemID={item.id} picture={item.picture} />
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
                        {item.name}
                      </Typography>
                    </TableCell>

                    {/* Description */}
                    <TableCell>
                      <Typography
                        sx={{ fontSize: 13, color: "text.secondary" }}
                      >
                        {item.description}
                      </Typography>
                    </TableCell>

                    {/* Rate */}
                    <TableCell align="right">
                      <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                        ${item.rate.toFixed(2)}
                      </Typography>
                    </TableCell>

                    <TableCell align="right">
                      <Typography sx={{ fontSize: 14 }}>
                        {item.discount}%
                      </Typography>
                    </TableCell>

                    <TableCell align="center">
                      <Box
                        component="div"
                        sx={{
                          display: "flex",
                          justifyContent: "center",
                          gap: 1,
                        }}
                      >
                        <IconButton
                          size="small"
                          sx={{
                            border: "1px solid #e5e8ef",
                            borderRadius: 2,
                          }}
                          onClick={() => handleEditItem(item.id)}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          sx={{
                            border: "1px solid #e5e8ef",
                            borderRadius: 2,
                          }}
                          onClick={() => handleDeleteItem(item.id)}
                        >
                          <DeleteOutlineOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}

                {paged.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Typography
                        sx={{
                          textAlign: "center",
                          py: 4,
                          color: "text.secondary",
                        }}
                      >
                        No items found
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Divider />

          <TablePagination
            component="div"
            count={filtered.length}
            page={page}
            onPageChange={handleChangePage}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[5, 10, 25]}
            sx={{
              px: 2,
              py: 1.5,
              backgroundColor: "#ffffff",
              ".MuiTablePagination-toolbar": {
                gap: 1,
                flexWrap: "wrap",
              },
            }}
          />
        </Paper>
      </Box>

      <ItemDialog
        key={`${editingItemID ?? "new"}-${dialogOpen}`}
        open={dialogOpen}
        itemID={editingItemID ?? undefined}
        initial={
          selectedItem
            ? {
                name: selectedItem.name,
                description: selectedItem.description,
                rate: selectedItem.rate,
                discount: selectedItem.discount,
                picture: selectedItem.picture,
              }
            : undefined
        }
        onClose={() => {
          setDialogOpen(false);
          setEditingItemID(null);
        }}
        onSaved={handleSave}
      />
    </>
  );
};

export default ItemMaster;
