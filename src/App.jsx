import { Toaster } from "@/components/ui/toaster"
import { lazy, Suspense } from "react";
import { ThemeProvider } from "next-themes";
import { TabMemoryProvider } from "@/lib/TabMemoryContext";
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import Layout from './components/Layout';
import { WishlistProvider } from "@/lib/WishlistContext";
import { CartProvider } from "@/lib/CartContext";
import { lazyRetry } from "@/lib/lazyRetry";
import LazyErrorBoundary from "@/components/LazyErrorBoundary";

const PageFallback = (
  <div className="flex items-center justify-center py-20">
    <div className="w-6 h-6 border-4 border-muted border-t-primary rounded-full animate-spin" />
  </div>
);

const Home = lazy(lazyRetry(() => import("./pages/Home")));
const Sell = lazy(lazyRetry(() => import("./pages/Sell")));
const ProductDetail = lazy(lazyRetry(() => import("./pages/ProductDetail")));
const Orders = lazy(lazyRetry(() => import("./pages/Orders")));
const Profile = lazy(lazyRetry(() => import("./pages/Profile")));
const BuyerProtection = lazy(lazyRetry(() => import("./pages/BuyerProtection")));
const TermsAndConditions = lazy(lazyRetry(() => import("./pages/TermsAndConditions")));
const PrivacyPolicy = lazy(lazyRetry(() => import("./pages/PrivacyPolicy")));
const SellerDashboard = lazy(lazyRetry(() => import("./pages/SellerDashboard")));
const SellerInventory = lazy(lazyRetry(() => import("./pages/SellerInventory")));
const About = lazy(lazyRetry(() => import("./pages/About")));
const BuyerProtectionAssistant = lazy(lazyRetry(() => import("./pages/BuyerProtectionAssistant")));
const Admin = lazy(lazyRetry(() => import("./pages/Admin")));
const Wishlist = lazy(lazyRetry(() => import("./pages/Wishlist")));
const SellerStorefront = lazy(lazyRetry(() => import("./pages/SellerStorefront")));
const SellerMessages = lazy(lazyRetry(() => import("./pages/SellerMessages")));
const Returns = lazy(lazyRetry(() => import("./pages/Returns")));
const Account = lazy(lazyRetry(() => import("./pages/mobile/Account")));
const AccountSettings = lazy(lazyRetry(() => import("./pages/AccountSettings")));
const Categories = lazy(lazyRetry(() => import("./pages/mobile/Categories")));
const MobileSearch = lazy(lazyRetry(() => import("./pages/mobile/Search")));
const Category = lazy(lazyRetry(() => import("./pages/Category")));
const Notifications = lazy(lazyRetry(() => import("./pages/Notifications")));
const OAuthConsent = lazy(lazyRetry(() => import("./pages/OAuthConsent")));
const Onboarding = lazy(lazyRetry(() => import("./pages/Onboarding")));
const OrderDetail = lazy(lazyRetry(() => import("./pages/OrderDetail")));
const Basket = lazy(lazyRetry(() => import("./pages/Basket")));
const Contact = lazy(lazyRetry(() => import("./pages/Contact")));

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // The OAuth consent page handles its own signed-out redirect (preserving the
  // MCP ctx handle), so it must render outside the auth gate below — a guard
  // would strip the ctx context before the page can carry it into returnTo.
  if (window.location.pathname === "/oauth/consent") {
    return (
      <Routes>
        <Route path="/oauth/consent" element={<Suspense fallback={PageFallback}><OAuthConsent /></Suspense>} />
      </Routes>
    );
  }

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <WishlistProvider>
      <CartProvider>
      <TabMemoryProvider>
      <LazyErrorBoundary>
      <Routes>
        <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/sell" element={<Sell />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/order/:id" element={<OrderDetail />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/buyer-protection" element={<BuyerProtection />} />
        <Route path="/terms" element={<TermsAndConditions />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/seller-dashboard" element={<SellerDashboard />} />
        <Route path="/seller-inventory" element={<SellerInventory />} />
        <Route path="/about" element={<About />} />
        <Route path="/buyer-protection-assistant" element={<BuyerProtectionAssistant />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/seller/:email" element={<SellerStorefront />} />
        <Route path="/messages" element={<SellerMessages />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/returns" element={<Returns />} />
        <Route path="/category/:category" element={<Category />} />
        <Route path="/account" element={<Account />} />
        <Route path="/account-settings" element={<AccountSettings />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/search" element={<MobileSearch />} />
        <Route path="/basket" element={<Basket />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<PageNotFound />} />
      </Route>
        <Route path="/welcome" element={<Suspense fallback={PageFallback}><Onboarding /></Suspense>} />
        </Routes>
      </LazyErrorBoundary>
      </TabMemoryProvider>
      </CartProvider>
    </WishlistProvider>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <Router>
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </ThemeProvider>
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App