import React, { useMemo, useState, type ChangeEvent } from "react";
import {
  Box,
  Grid,
  TextField,
  Typography,
  Button,
  Paper,
  Divider,
  IconButton,
  InputAdornment,
  LinearProgress,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import ImageOutlined from "@mui/icons-material/ImageOutlined";
import { useNavigate } from "react-router-dom";
import { useSignupMutation } from "../api/auth";
import { toast } from "react-toastify";
import ReceiptIcon from "@mui/icons-material/Receipt";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    backgroundColor: "#fff",
  },
};

const Signup: React.FC = () => {
  const [logoPreview, setLogoPreview] = useState<string>("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [industry, setIndustry] = useState("");
  const [currencySymbol, setCurrencySymbol] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [signup, { isLoading }] = useSignupMutation();

  const navigate = useNavigate();

  const handleLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      setLogoPreview(URL.createObjectURL(file));
      setLogoFile(file);
    }
  };

  const passwordStrength = useMemo(() => {
    if (
      password.length >= 8 &&
      /[A-Za-z]/.test(password) &&
      /\d/.test(password)
    )
      return { label: "Strong", value: 100 };

    if (password.length >= 6) return { label: "Moderate", value: 60 };

    return { label: "Weak", value: 30 };
  }, [password]);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!firstName.trim()) {
      newErrors.firstName = "Please enter your first name.";
    }

    if (!lastName.trim()) {
      newErrors.lastName = "Please enter your last name.";
    }

    if (!email.trim()) {
      newErrors.email = "Enter a valid email address.";
    }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!password) {
      newErrors.password = "Password must be at least 8 characters long.";
    }
    else if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/\d/.test(password)
    ) {
      newErrors.password = "Password must contain letters and numbers.";
    }

    if (!companyName.trim()) {
      newErrors.companyName = "Please enter your company name.";
    }

    if (!address.trim()) {
      newErrors.address = "Please enter company address.";
    }

    if (!city.trim()) {
      newErrors.city = "Please enter city.";
    }

    if (!zipCode.trim()) {
      newErrors.zipCode = "Zip must be exactly 6 digits.";
    }
    else if (!/^\d{6}$/.test(zipCode)) {
      newErrors.zipCode = "Zip must be exactly 6 digits.";
    }

    if (!currencySymbol.trim()) {
      newErrors.currencySymbol = "Enter a valid currency symbol.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSignup = async () => {
    if (!validate()) return;

    setError(null);

    try {
      const formData = new FormData();
      formData.append("FirstName", firstName.trim());
      formData.append("LastName", lastName.trim());
      formData.append("Email", email.trim());
      formData.append("Password", password);
      formData.append("CompanyName", companyName.trim());
      formData.append("Address", address.trim());
      formData.append("City", city.trim());
      formData.append("ZipCode", zipCode.trim());
      formData.append("Industry", industry.trim());
      formData.append("CurrencySymbol", currencySymbol.trim());
      if (logoFile) {
        formData.append("CompanyLogo", logoFile);
      }

      const data = await signup(formData).unwrap();

      if (data?.token) {
        document.cookie = `auth_token=${data.token}; path=/;`;
      }

      navigate("/invoices");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
      toast.error(err instanceof Error ? err.message : "Signup failed");
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        backgroundColor: "#f5f5f5",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box
        sx={{
          textAlign: "center",
          py: 2,
          borderBottom: "1px solid #e0e0e0",
          backgroundColor: "#FAFAFA",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 1,
        }}
      >
        <ReceiptIcon sx={{ fontSize: 32, color: "#171717" }} />
        <Typography variant="h6" sx={{ fontWeight: 500, color: "#111827" }}>
          InvoiceApp
        </Typography>
      </Box>

      <Box
        sx={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          px: { xs: 2, sm: 3 },
          py: { xs: 4, md: 6 },
        }}
      >
        <Box sx={{ textAlign: "center", mb: { xs: 3, md: 4 } }}>
          <Typography variant="h5" sx={{ fontWeight: 500, color: "#111827" }}>
            Create Your Account
          </Typography>
          <Typography sx={{ fontSize: 14, color: "#6B7280", mt: 1 }}>
            Set up your company and start invoicing in minutes.
          </Typography>
        </Box>
        <Paper
          elevation={0}
          sx={{
            width: "100%",
            maxWidth: 1040,
            p: { xs: 3, sm: 4, md: 5 },
          }}
        >
          <Box
            sx={{
              borderRadius: 3,
              p: { xs: 2, md: 3 },
              backgroundColor: "#ffffff",
            }}
          >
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
                  minHeight: 1,
                  flex: 1,
                  minWidth: 0,
                  width: "100%",
                  xs: 12,
                  md: 6,
                }}
              >
                <Typography
                  sx={{
                    fontWeight: 600,
                    mb: 3,
                    borderBottom: "1px solid #E5E7EB",
                    pb: 1,
                    color: "#111827",
                  }}
                >
                  User Information
                </Typography>

                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    mb: 1,
                    color: "#4B5563",
                    textAlign: "start",
                  }}
                >
                  First Name*
                </Typography>
                <TextField
                  placeholder="Enter first name"
                  fullWidth
                  size="small"
                  margin="dense"
                  sx={fieldSx}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  error={!!errors.firstName}
                  helperText={errors.firstName}
                />

                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    mb: 1,
                    mt: 1.5,
                    color: "#4B5563",
                    textAlign: "start",
                  }}
                >
                  Last Name*
                </Typography>
                <TextField
                  placeholder="Enter last name"
                  fullWidth
                  size="small"
                  margin="dense"
                  sx={fieldSx}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  error={!!errors.lastName}
                  helperText={errors.lastName}
                />

                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    mb: 1,
                    mt: 1.5,
                    color: "#4B5563",
                    textAlign: "start",
                  }}
                >
                  Email*
                </Typography>
                <TextField
                  placeholder="Enter your email"
                  fullWidth
                  size="small"
                  margin="dense"
                  sx={fieldSx}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={!!errors.email}
                  helperText={errors.email}
                />

                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    mb: 1,
                    mt: 1.5,
                    color: "#4B5563",
                    textAlign: "start",
                  }}
                >
                  Password*
                </Typography>
                <TextField
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  fullWidth
                  size="small"
                  margin="dense"
                  sx={fieldSx}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={!!errors.password}
                  helperText={errors.password}
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            size="small"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <Box sx={{ mt: 1.5 }}>
                  <LinearProgress
                    variant="determinate"
                    value={passwordStrength.value}
                    sx={{
                      height: 6,
                      borderRadius: 5,
                      backgroundColor: "#E5E7EB",
                      "& .MuiLinearProgress-bar": {
                        backgroundColor: "#6B7280",
                      },
                    }}
                  />
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#6B7280",
                      mt: 1,
                      display: "block",
                      textAlign: "start",
                    }}
                  >
                    Password strength: {passwordStrength.label}
                  </Typography>
                </Box>
              </Grid>

              <Grid
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  minHeight: 1,
                  flex: 1,
                  minWidth: 0,
                  width: "100%",
                  xs: 12,
                  md: 6,
                }}
              >
                <Typography
                  sx={{
                    fontWeight: 600,
                    mb: 3,
                    borderBottom: "1px solid #E5E7EB",
                    pb: 1,
                    color: "#111827",
                  }}
                >
                  Company Information
                </Typography>

                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    mb: 1,
                    color: "#4B5563",
                    textAlign: "start",
                  }}
                >
                  Company Name*
                </Typography>
                <TextField
                  placeholder="Enter company name"
                  fullWidth
                  size="small"
                  margin="dense"
                  sx={fieldSx}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  error={!!errors.companyName}
                  helperText={errors.companyName}
                />

                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    mb: 1.5,
                    mt: 1.5,
                    color: "#4B5563",
                    textAlign: "start",
                  }}
                >
                  Company Logo
                </Typography>
                <Box
                  sx={{
                    display: "flex",
                    gap: 2,
                    flexWrap: "wrap",
                    alignItems: "center",
                    mt: 1,
                  }}
                >
                  <Button
                    component="label"
                    sx={{
                      minWidth: 0,
                      width: 74,
                      height: 74,
                      border: "1px dashed #D1D5DB",
                      borderRadius: 2,
                      p: 0,
                      bgcolor: "#F8FAFC",
                      color: "#9CA3AF",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      "&:hover": {
                        borderColor: "#9CA3AF",
                        bgcolor: "#F3F4F6",
                      },
                    }}
                  >
                    {logoPreview ? (
                      <Box
                        component="img"
                        src={logoPreview}
                        alt="Logo preview"
                        sx={{
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          borderRadius: 1,
                        }}
                      />
                    ) : (
                      <ImageOutlined sx={{ fontSize: 28 }} />
                    )}
                    <input
                      hidden
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={handleLogoChange}
                    />
                  </Button>

                  <Box
                    sx={{
                      flex: 1,
                      minWidth: 200,
                      height: 74,
                      border: "1px solid #D1D5DB",
                      borderRadius: 2,
                      px: 2,
                      display: "flex",
                      alignItems: "center",
                      bgcolor: "#fff",
                      color: "#6B7280",
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: 14,
                        color: logoFile ? "#111827" : "#6B7280",
                      }}
                    >
                      {logoFile?.name ?? "No file chosen"}
                    </Typography>
                  </Box>
                </Box>
                <Typography
                  variant="caption"
                  sx={{
                    color: "#6B7280",
                    mt: 1,
                    display: "block",
                    textAlign: "start",
                  }}
                >
                  Max 2-5 MB
                </Typography>

                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    mb: 1.25,
                    mt: 2,
                    color: "#4B5563",
                    textAlign: "start",
                  }}
                >
                  Address*
                </Typography>
                <TextField
                  placeholder="Enter company address"
                  multiline
                  rows={2}
                  fullWidth
                  size="small"
                  margin="dense"
                  sx={fieldSx}
                  value={address}
                  error={!!errors.address}
                  helperText={errors.address}
                  onChange={(e) => setAddress(e.target.value)}
                />

                <Grid container spacing={2} sx={{ mt: 0.5 }}>
                  <Grid sx={{ xs: 12, sm: 6 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        display: "block",
                        mb: 1,
                        color: "#4B5563",
                        textAlign: "start",
                      }}
                    >
                      City*
                    </Typography>
                    <TextField
                      placeholder="Enter city"
                      fullWidth
                      size="small"
                      margin="dense"
                      sx={fieldSx}
                      value={city}
                      error={!!errors.city}
                      helperText={errors.city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </Grid>
                  <Grid sx={{ xs: 12, sm: 6 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        display: "block",
                        mb: 1,
                        color: "#4B5563",
                        textAlign: "start",
                      }}
                    >
                      Zip Code*
                    </Typography>
                    <TextField
                      placeholder="6 digit zip code"
                      fullWidth
                      size="small"
                      margin="dense"
                      sx={fieldSx}
                      value={zipCode}
                      error={!!errors.zipCode}
                      helperText={errors.zipCode}
                      onChange={(e) => setZipCode(e.target.value)}
                    />
                  </Grid>
                </Grid>

                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    mb: 1,
                    mt: 1.5,
                    color: "#4B5563",
                    textAlign: "start",
                  }}
                >
                  Industry*
                </Typography>
                <TextField
                  placeholder="Industry type"
                  fullWidth
                  size="small"
                  margin="dense"
                  sx={fieldSx}
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                />

                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    mb: 1,
                    mt: 1.5,
                    color: "#4B5563",
                    textAlign: "start",
                  }}
                >
                  Currency Symbol*
                </Typography>
                <TextField
                  placeholder="$, ₹, €, AED"
                  fullWidth
                  size="small"
                  margin="dense"
                  sx={fieldSx}
                  value={currencySymbol}
                  error={!!errors.currencySymbol}
                  helperText={errors.currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value)}
                />
              </Grid>
            </Grid>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              justifyContent: "space-between",
              alignItems: { xs: "stretch", sm: "center" },
              gap: 2,
            }}
          >
            <Typography variant="body2" sx={{ color: "#4B5563" }}>
              Already have an account?{" "}
              <Box
                component="span"
                sx={{ cursor: "pointer", color: "#111827", fontWeight: 600 }}
                onClick={() => navigate("/login")}
              >
                Login
              </Box>
            </Typography>

            {error && (
              <Typography color="error" variant="body2">
                {error}
              </Typography>
            )}

            <Button
              variant="contained"
              sx={{
                backgroundColor: "#111827",
                textTransform: "none",
                px: 5,
                py: 1.25,
                alignSelf: { xs: "flex-start", sm: "auto" },
                "&:hover": { backgroundColor: "#1F2937" },
              }}
              disabled={isLoading}
              onClick={handleSignup}
            >
              {isLoading ? "Creating account..." : "Sign Up"}
            </Button>
          </Box>
        </Paper>
      </Box>

      <Box
        sx={{
          textAlign: "center",
          py: 2,
          borderTop: "1px solid #e0e0e0",
          bgcolor: "#f9f9f9",
        }}
      >
        © {new Date().getFullYear()} Your Company. All rights reserved.
      </Box>
    </Box>
  );
};

export default Signup;
