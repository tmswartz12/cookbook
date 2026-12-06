import { lazy, Suspense, type ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Header } from "./components/Header";
import { useAuth } from "./components/AuthProvider";
import { GalleryPage } from "./pages/GalleryPage";
import { BennyMark } from "./components/Logo";

// Code-split the routes a visitor doesn't need on first paint (keeps the
// gallery launch light; the form route also pulls in the image uploader).
const RecipePage = lazy(() =>
  import("./pages/RecipePage").then((m) => ({ default: m.RecipePage })),
);
const RecipeFormPage = lazy(() =>
  import("./pages/RecipeFormPage").then((m) => ({ default: m.RecipeFormPage })),
);
const AdminPage = lazy(() => import("./pages/AdminPage").then((m) => ({ default: m.AdminPage })));
const NotFoundPage = lazy(() =>
  import("./pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })),
);

/**
 * Editor-only route guard. Logged-out visitors go to /admin (the hidden sign-in
 * surface, so they can sign in and come back); signed-in non-editors are sent home.
 */
function RequireEditor({ children }: { children: ReactElement }) {
  const { user, isEditor, isLoading } = useAuth();
  if (isLoading) return <PageSpinner />;
  if (isEditor) return children;
  return <Navigate to={user ? "/" : "/admin"} replace />;
}

function PageSpinner() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-muted" aria-busy="true">
      <BennyMark className="h-14 w-14 animate-bounce" />
      <span className="font-bold">One sec, Benny's fetching it…</span>
    </div>
  );
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50
          focus:rounded-full focus:border-2 focus:border-ink focus:bg-mustard focus:px-4 focus:py-2 focus:font-bold focus:text-ink"
      >
        Skip to content
      </a>
      <Header />
      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8"
      >
        <Suspense fallback={<PageSpinner />}>
          <Routes>
            <Route path="/" element={<GalleryPage />} />
            <Route path="/recipe/:slug" element={<RecipePage />} />
            <Route
              path="/new"
              element={
                <RequireEditor>
                  <RecipeFormPage mode="create" />
                </RequireEditor>
              }
            />
            <Route
              path="/recipe/:slug/edit"
              element={
                <RequireEditor>
                  <RecipeFormPage mode="edit" />
                </RequireEditor>
              }
            />
            <Route path="/login" element={<Navigate to="/admin" replace />} />
            {/* Hidden sign-in + editor dashboard. Public route so logged-out
                editors can reach the sign-in; the page itself gates content. */}
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
      <footer className="mt-10 border-t-2 border-ink bg-ink text-paper">
        <div className="checker h-2.5 border-b-2 border-ink" aria-hidden />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6">
          <div className="flex items-center gap-3">
            <BennyMark className="h-10 w-10" />
            <p className="font-display text-xl uppercase leading-none">
              Cooked with love
              <span className="mt-1 block font-body text-xs font-bold normal-case tracking-normal text-paper/70">
                by Tyler, Sarah &amp; Benny · {new Date().getFullYear()}
              </span>
            </p>
          </div>
          <p className="text-sm text-paper/70">Every recipe here, we actually made.</p>
        </div>
      </footer>
    </div>
  );
}
