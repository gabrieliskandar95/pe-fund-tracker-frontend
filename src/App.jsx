import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import NavBar from "./components/NavBar";
import StatusBar from "./components/StatusBar";
import FundSearch from "./pages/FundSearch";
import FundDetail from "./pages/FundDetail";
import Visualizations from "./pages/Visualizations";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
          <NavBar />
          <main style={{ flex: 1 }}>
            <Routes>
              <Route path="/" element={<FundSearch />} />
              <Route path="/funds/:id" element={<FundDetail />} />
              <Route path="/viz" element={<Visualizations />} />
            </Routes>
          </main>
          <StatusBar />
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
