import React, { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  AppBar,
  Box,
  Button,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";

const navButtonSx = (active: boolean) => ({
  color: active ? "#fff" : "rgba(255,255,255,0.85)",
  fontWeight: active ? 600 : 400,
  textTransform: "none" as const,
  borderBottom: active ? "2px solid #fff" : "2px solid transparent",
  borderRadius: 0,
  px: 1.5,
  minWidth: "auto",
});

const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const authToken = document.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith("auth_token="))
      ?.split("=")[1];

    if (!authToken) {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  const isActive = (prefix: string) =>
    pathname === prefix || pathname.startsWith(prefix + "/");

  const logout = () => {
    document.cookie = "auth_token=; path=/; max-age=0";
    navigate("/login", { replace: true });
  };

  const navItems = [
    { label: "Items", path: "/items" },
    { label: "Invoices", path: "/invoices" },
  ];

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f8f8f8" }}>
      <AppBar
        position="static"
        elevation={0}
        sx={{
          bgcolor: "#1f1f1f",
          borderBottom: "1px solid #374151",
        }}
      >
        <Toolbar sx={{ display: "flex", alignItems: "center" }}>
          
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <IconButton
              onClick={() => setMobileOpen(true)}
              sx={{ display: { xs: "block", md: "none" }, color: "#fff" }}
            >
              <MenuIcon />
            </IconButton>

            <Typography sx={{ fontWeight: 700, fontSize: 18 }}>
              InvoiceApp
            </Typography>

            <Box sx={{ display: { xs: "none", md: "flex" }, gap: 1 }}>
              <Button
                onClick={() => navigate("/items")}
                sx={navButtonSx(isActive("/items"))}
              >
                Items
              </Button>

              <Button
                onClick={() => navigate("/invoices")}
                sx={navButtonSx(
                  isActive("/invoices") || pathname.startsWith("/invoice/")
                )}
              >
                Invoices
              </Button>
            </Box>
          </Box>

          <Button
            onClick={logout}
            sx={{
              ml: "auto",
              color: "rgba(255,255,255,0.8)",
              textTransform: "none",
              fontSize: { xs: 12, md: 14 },
            }}
          >
            Log out
          </Button>
        </Toolbar>
      </AppBar>

      <Drawer
        anchor="left"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
      >
        <Box sx={{ width: 220 }}>
          <List>
            {navItems.map((item) => (
              <ListItemButton
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setMobileOpen(false);
                }}
              >
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}

            <ListItemButton
              onClick={() => {
                logout();
                setMobileOpen(false);
              }}
            >
              <ListItemText primary="Log out" />
            </ListItemButton>
          </List>
        </Box>
      </Drawer>

      <Outlet />
    </Box>
  );
};
export default AppLayout;