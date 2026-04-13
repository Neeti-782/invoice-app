import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import { CircularProgress, Box } from "@mui/material";

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <Box
            sx={{
              height: "100vh",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <CircularProgress />
          </Box>
        }
      >
        <AppRoutes />
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
