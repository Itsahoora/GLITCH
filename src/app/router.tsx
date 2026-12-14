import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { AppErrorBoundary } from "./AppErrorBoundary";
import { HomePage } from "@/pages/Home/HomePage";
import { LibraryPage } from "@/pages/Library/LibraryPage";
import { ProfilePage } from "@/pages/Profile/ProfilePage";
import { SettingsPage } from "@/pages/Settings/SettingsPage";
import { NotFoundPage } from "@/pages/NotFound/NotFoundPage";

const ShiftGame = lazy(() => import("@/games/shift").then((module) => ({ default: module.ShiftGame })));
const RewindGame = lazy(() => import("@/games/rewind").then((module) => ({ default: module.RewindGame })));
const GlitchRunGame = lazy(() => import("@/games/glitch-run").then((module) => ({ default: module.GlitchRunGame })));

function ShiftRoute() {
  return (
    <AppErrorBoundary>
      <Suspense fallback={<LoadingScreen label="Initializing SHIFT simulation" />}>
        <ShiftGame />
      </Suspense>
    </AppErrorBoundary>
  );
}

function RewindRoute() {
  return (
    <AppErrorBoundary>
      <Suspense fallback={<LoadingScreen label="Restoring REWIND timeline" />}>
        <RewindGame />
      </Suspense>
    </AppErrorBoundary>
  );
}

function GlitchRunRoute() {
  return (
    <AppErrorBoundary>
      <Suspense fallback={<LoadingScreen label="Compiling GLITCH RUN track" />}>
        <GlitchRunGame />
      </Suspense>
    </AppErrorBoundary>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="/play/shift" element={<ShiftRoute />} />
      <Route path="/play/rewind" element={<RewindRoute />} />
      <Route path="/play/glitch-run" element={<GlitchRunRoute />} />
    </Routes>
  );
}
