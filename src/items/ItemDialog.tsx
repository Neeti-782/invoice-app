import React, { type ChangeEvent, useMemo, useState, useEffect } from "react";
import {
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  OutlinedInput,
  TextField,
  Typography,
} from "@mui/material";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import {
  useGetItemImageQuery,
  useUpdateItemPictureMutation,
} from "../api/item";
import { API_BASE_URL } from "../api/config";
import { toast } from "react-toastify";

type ItemDialogProps = {
  open: boolean;
  itemID?: number;
  initial?: {
    name?: string;
    description?: string;
    rate?: number;
    discount?: number;
    picture?: string;
  };
  onClose: () => void;
  onSaved: (payload: {
    name: string;
    description: string;
    rate: number;
    discount: number;
    picture?: File | null;
  }) => void;
};

const getItemImageSource = (value: string, itemID?: number) => {
  if (!value) return "";
  if (value.startsWith("http") || value.startsWith("data:") || value.startsWith("blob:")) {
    return value;
  }

  return itemID ? `${API_BASE_URL}/Item/Picture/${itemID}` : value;
};

const ItemDialog: React.FC<ItemDialogProps> = ({
  open,
  itemID,
  initial,
  onClose,
  onSaved,
}) => {
  const [name, setName] = useState(initial?.name || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [rate, setRate] = useState(initial?.rate?.toString() || "");
  const [discount, setDiscount] = useState(initial?.discount?.toString() || "");
  const [pictureFile, setPictureFile] = useState<File | null>(null);
  const [updateItemPicture] = useUpdateItemPictureMutation();
  const { data: serverImage } = useGetItemImageQuery(itemID ?? 0, {
    skip: !itemID,
  });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(initial?.name || "");
    setDescription(initial?.description || "");
    setRate(initial?.rate?.toString() || "");
    setDiscount(initial?.discount?.toString() || "");
    setPictureFile(null);
  }, [open, initial]);

  const previewUrl = useMemo(() => {
    if (pictureFile) {
      return URL.createObjectURL(pictureFile);
    }

    return getItemImageSource(serverImage || initial?.picture || "", itemID);
  }, [pictureFile, serverImage, initial?.picture, itemID]);

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const remaining = useMemo(() => 500 - description.length, [description]);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPictureFile(file);

      if (itemID) {
        try {
          await updateItemPicture({ itemID, file }).unwrap();
          toast.success("Item picture updated");
        } catch {
          toast.error("Upload failed");
        }
      }
    }
  };

  const handleSave = () => {
    if (!name.trim() || !rate) return;
    onSaved({
      name: name.trim(),
      description: description.trim(),
      rate: parseFloat(rate || "0"),
      discount: parseFloat(discount || "0"),
      picture: pictureFile,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", py: 2, pr: 2 }}>
        <Typography sx={{ fontWeight: 400, fontSize: 18, color: "#171717" }}>New Item</Typography>
        <IconButton size="small" onClick={onClose}>
          <CloseOutlinedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ pt: 0, pb: 2 }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <Box>
            <Typography sx={{ fontWeight: 600, fontSize: 14, mb: 1 }}>
              Item Picture
            </Typography>

            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                gap: 2,
                alignItems: { xs: "flex-start", sm: "center" },
              }}
            >
              <Box
                sx={{
                  width: 96,
                  height: 96,
                  borderRadius: 2,
                  bgcolor: "#f8fafc",
                  border: "1px dashed #d1d5db",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#9ca3af",
                }}
              >
                {previewUrl ? (
                  <Avatar
                    variant="rounded"
                    src={previewUrl}
                    sx={{ width: 80, height: 80 }}
                  />
                ) : (
                  <>
                    <ImageOutlinedIcon sx={{ fontSize: 26, mb: 1 }} />
                    <Typography sx={{ fontSize: 12 }}>Preview</Typography>
                  </>
                )}
              </Box>

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    width: "100%",
                    mb: 1,
                    flexWrap: "wrap",
                  }}
                >
                  <Button
                    variant="outlined"
                    component="label"
                    sx={{ textTransform: "none", borderRadius: 2, color: "#4b5563", borderColor: "#d1d5db" }}
                  >
                    Choose File
                    <input
                      hidden
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={handleFile}
                    />
                  </Button>
                  <Typography
                    sx={{
                      fontSize: 13,
                      color: "text.secondary",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {pictureFile?.name || "No file chosen"}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                  PNG or JPG, max 5MB
                </Typography>
              </Box>
            </Box>
          </Box>

          <Box>
            <Typography sx={{ fontWeight: 600, fontSize: 14, mb: 1 }}>
              Item Name*
            </Typography>
            <TextField
              placeholder="Enter item name"
              fullWidth
              value={name}
              onChange={(e) => setName(e.target.value)}
              size="small"
            />
          </Box>

          <Box>
            <Typography sx={{ fontWeight: 600, fontSize: 14, mb: 1 }}>
              Description
            </Typography>
            <TextField
              placeholder="Enter item description"
              fullWidth
              multiline
              minRows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 500))}
              sx={{ backgroundColor: "#ffffff" }}
            />
            <Typography sx={{ fontSize: 12, color: "text.secondary", textAlign: "right", mt: 0.5 }}>
              {remaining}/500
            </Typography>
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
            <Box>
              <Typography sx={{ fontWeight: 600, fontSize: 14, mb: 1 }}>
                Sale Rate*
              </Typography>
              <OutlinedInput
                placeholder="0.00"
                fullWidth
                type="number"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                inputProps={{ min: 0, step: "0.01" }}
                sx={{ borderRadius: 1.5, height: 42, px: 1 }}
              />
            </Box>

            <Box>
              <Typography sx={{ fontWeight: 600, fontSize: 14, mb: 1 }}>
                Discount %
              </Typography>
              <OutlinedInput
                placeholder="0"
                fullWidth
                type="number"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                inputProps={{ min: 0, max: 100, step: "0.01" }}
                sx={{ borderRadius: 1.5, height: 42, px: 1 }}
              />
            </Box>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, bgcolor: "#f8f8f8" }}>
        <Button onClick={onClose} sx={{ color: "#4b5563", textTransform: "none" }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          sx={{
            textTransform: "none",
            backgroundColor: "#3b3b3b",
            "&:hover": { backgroundColor: "#2f2f2f" },
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ItemDialog;
