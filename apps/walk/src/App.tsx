import { useEffect } from "react";
import { captureAffiliateRef } from "./lib/entitlementClient";
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation
} from "./lib/router";
import { GuidePage } from "./pages/GuidePage";
import { HubPage } from "./pages/HubPage";
import { SiteWalkPage } from "./pages/SiteWalkPage";

function AffiliateRefCapture() {
  const location = useLocation();

  useEffect(() => {
    captureAffiliateRef(location.search);
  }, [location.search]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <AffiliateRefCapture />
      <Routes>
        <Route path="/" element={<HubPage />} />
        <Route path="/guides" element={<GuidePage />} />
        <Route path="/guides/:slug" element={<GuidePage />} />
        <Route path="/:siteId" element={<SiteWalkPage />} />
        <Route path="*" element={<HubPage />} />
      </Routes>
    </BrowserRouter>
  );
}
