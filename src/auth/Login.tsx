import React, { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Link,
  Divider,
  FormControlLabel,
  Checkbox,
  InputAdornment,
  IconButton,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useLoginMutation } from "../api/auth";
import ReceiptIcon from "@mui/icons-material/Receipt";
import { Visibility, VisibilityOff } from "@mui/icons-material";

const Login: React.FC = () => {
  const [remember, setRemember] = useState<boolean>(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const [login, { isLoading }] = useLoginMutation();

  const handleLogin = async () => {
    setError(null);
    if (!email || !password) {
      setError("Email and password are required.");
      return;
    }

    try {
      const data = await login({
        email,
        password,
        rememberMe: remember,
      }).unwrap();

      if (!data?.token) {
        throw new Error("Token missing in response.");
      }

      const expires = remember
        ? `; expires=${new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000
          ).toUTCString()}`
        : "";

      document.cookie = `auth_token=${data.token}${expires}; path=/; SameSite=Lax`;

      navigate("/invoices");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Login failed. Please try again.";
      setError(message);
      toast.error(message);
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
          backgroundColor: "#fff",
          display: "flex",
          justifyContent: "center",
        }}
      >
        <ReceiptIcon sx={{ fontSize: 32, color: "#171717" }} />
        <Typography variant="h6" sx={{ fontWeight: 400, color: "#262626" }}>
          InvoiceApp
        </Typography>
      </Box>

      <Box
        sx={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Paper
          elevation={2}
          sx={{
            width: 400,
            p: 4,
          }}
        >
          <Box sx={{ textAlign: "center", mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              Welcome Back
            </Typography>

            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Log in to your account.
            </Typography>
          </Box>

          <TextField
            label="Email Address"
            placeholder="Enter your email"
            fullWidth
            margin="normal"
            size="small"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <TextField
            type={showPassword ? "text" : "password"}
            fullWidth
            size="small"
            margin="dense"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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

          <FormControlLabel
            sx={{ textAlign: "start", color: "#525252", mt: 1 }}
            control={
              <Checkbox
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
            }
            label="Remember me"
          />

          {error && (
            <Typography color="error" variant="body2" sx={{ mb: 1 }}>
              {error}
            </Typography>
          )}

          <Box sx={{ textAlign: "right", mt: 2 }}>
            <Button
              variant="contained"
              sx={{
                backgroundColor: "#525252",
                px: 4,
                "&:hover": {
                  backgroundColor: "#333",
                },
              }}
              disabled={isLoading}
              onClick={handleLogin}
            >
              {isLoading ? "Signing in..." : "Login"}
            </Button>
          </Box>

          <Box sx={{ textAlign: "center", mt: 3, color: "#525252" }}>
            <Link href="/signup" sx={{ color: "#525252" }} underline="none">
              Create account
            </Link>
          </Box>
        </Paper>
      </Box>

      <Divider />

      <Box sx={{ textAlign: "center", py: 2, bgcolor: "#fff" }}>
        <Typography variant="body2" color="text.secondary">
          © {new Date().getFullYear()} Your Company. All rights reserved.
        </Typography>
      </Box>
    </Box>
  );
};

export default Login;
