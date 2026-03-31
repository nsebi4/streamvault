import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/hooks/use-auth";
import HomePage from "@/pages/home";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import BrowsePage from "@/pages/browse";
import ContentDetailPage from "@/pages/content-detail";
import WatchPage from "@/pages/watch";
import MyListPage from "@/pages/my-list";
import AdminPage from "@/pages/admin";
import NotFound from "@/pages/not-found";

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router hook={useHashLocation}>
          <Switch>
            <Route path="/" component={HomePage} />
            <Route path="/login" component={LoginPage} />
            <Route path="/register" component={RegisterPage} />
            <Route path="/browse" component={BrowsePage} />
            <Route path="/browse/:type" component={BrowsePage} />
            <Route path="/content/:id" component={ContentDetailPage} />
            <Route path="/watch/:id" component={WatchPage} />
            <Route path="/watch/:id/episode/:episodeId" component={WatchPage} />
            <Route path="/my-list" component={MyListPage} />
            <Route path="/admin" component={AdminPage} />
            <Route component={NotFound} />
          </Switch>
        </Router>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
