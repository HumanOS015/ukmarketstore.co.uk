import { Outlet, Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Home, PlusCircle, ShoppingBag, User, Shield, FileText, LayoutDashboard, Ban, Heart, MessageCircle, Bell, ShoppingCart } from "lucide-react";
import CookieConsent from "./CookieConsent";
import MobileTabBar from "./mobile/MobileTabBar";
import { base44 } from "@/api/base44Client";
import { useEffect, useState, Suspense } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useCart } from "@/lib/CartContext";

const navItems = [
{ to: "/", icon: Home, label: "Home" },
{ to: "/orders", icon: ShoppingBag, label: "Orders" },
{ to: "/seller-dashboard", icon: LayoutDashboard, label: "Selling" },
{ to: "/profile", icon: User, label: "Profile" }];


export default function Layout() {
  const location = useLocation();
  const { user } = useAuth();
  const { count: basketCount } = useCart();
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    let active = true;
    const loadUnread = async () => {
      if (!user?.email) return;
      try {
        await base44.functions.invoke("sync-notifications", {});
        const rows = await base44.entities.Notification.filter({ user_email: user.email, read: false }, "-created_date", 50);
        if (active) setUnreadNotifications(rows?.length || 0);
      } catch (err) {
        console.warn("Notification count unavailable", err);
      }
    };
    loadUnread();
    const timer = setInterval(loadUnread, 60000);
    return () => {active = false;clearInterval(timer);};
  }, [user?.email]);

  if (user?.banned) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
        <Ban className="w-12 h-12 text-destructive mb-4" />
        <h1 className="text-xl font-bold mb-2">Account Suspended</h1>
        <p className="text-sm text-muted-foreground max-w-sm">
          Your account has been banned from UKMarketStore. Please contact support if you believe this is an error.
        </p>
      </div>);

  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="max-w-7xl mx-auto px-3 md:px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src="https://media.base44.com/images/public/69cdac0e3dd4898d79118860/dd93ae03f_Copilot_20260912_230059.png"

            alt="UKMarketStore logo"
            className="w-9 h-9 md:w-10 md:h-10 rounded-lg object-contain opacity-100"
            fetchPriority="high" />
            
            <span className="font-bold tracking-tight text-base md:text-lg">UKMarketStore</span>
          </Link>
          <div className="flex items-center gap-1 md:gap-4">
            <Link to="/messages" aria-label="Messages" className="flex items-center justify-center h-9 w-9 md:h-auto md:w-auto shrink-0 rounded-lg text-muted-foreground hover:text-primary transition-colors">
              <MessageCircle className="w-4 h-4" />
            </Link>
            <Link to="/notifications" aria-label="Notifications" className="relative flex items-center justify-center h-9 w-9 md:h-auto md:w-auto shrink-0 rounded-lg text-muted-foreground hover:text-primary transition-colors">
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && <span className="absolute -top-2 -right-2 min-w-4 h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">{unreadNotifications > 9 ? "9+" : unreadNotifications}</span>}
            </Link>
            <Link
              to="/basket"
              aria-label="Basket"
              className="relative flex items-center justify-center h-9 w-9 md:h-auto md:w-auto shrink-0 rounded-lg text-muted-foreground hover:text-primary transition-colors">
              <ShoppingCart className="w-4 h-4" />
              {basketCount > 0 && <span className="absolute -top-2 -right-2 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center">{basketCount > 9 ? "9+" : basketCount}</span>}
            </Link>
            <Link
              to="/wishlist"
              aria-label="Saved"
              className="flex items-center justify-center h-9 w-9 md:h-auto md:w-auto shrink-0 rounded-lg text-muted-foreground hover:text-primary transition-colors">
              
              <Heart className="w-4 h-4" />
            </Link>
            <Link
              to="/buyer-protection"
              aria-label="Buyer Protection"
              className="flex items-center justify-center md:justify-start gap-1.5 text-xs font-medium hover:text-primary transition-colors h-9 w-9 md:h-auto md:w-auto md:mx-1 md:pl-20 shrink-0 rounded-lg md:rounded-none">
              
              <Shield className="w-4 h-4 md:w-3.5 md:h-3.5 text-[hsl(var(--chart-3))]" />
              <span className="hidden md:inline">Buyer Protection</span>
            </Link>
            <Link
              to="/terms"
              aria-label="Terms"
              className="flex items-center justify-center md:justify-start gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors h-9 w-9 md:h-auto md:w-auto md:pr-2 shrink-0 rounded-lg md:rounded-none">

              <FileText className="w-4 h-4 md:w-3.5 md:h-3.5 text-[hsl(var(--primary))]" />
              <span className="hidden md:inline">Terms</span>
            </Link>
            {user?.role === "admin" &&
            <Link
              to="/admin"
              className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors">
              
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Admin</span>
              </Link>
            }
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
          >
            <Suspense fallback={<div className="flex items-center justify-center py-20"><div className="w-6 h-6 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>}>
              <Outlet />
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card/50">
        <div className="max-w-7xl mx-auto px-4 pt-8 pb-20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-center sm:items-start gap-1">
            <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} UKMarketStore. All rights reserved.</p>
            <p className="text-xs text-muted-foreground">Trading name: UKMarketStore · Contact: <a href="https://mail.google.com/mail/?view=cm&fs=1&to=ukmarketstore1@gmail.com" target="_blank" rel="noreferrer" className="underline hover:text-primary transition-colors">ukmarketstore1@gmail.com</a></p>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/about" className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors">About</Link>
            <Link to="/contact" className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors">Contact</Link>
            <Link to="/buyer-protection" className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors">Buyer Protection</Link>
            <Link to="/returns" className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors">Returns</Link>
            <Link to="/terms" className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors">Terms</Link>
            <Link to="/privacy" className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors">Privacy</Link>
          </div>
        </div>
      </footer>

      {/* Bottom Nav — desktop only (mobile uses MobileTabBar) */}
      <nav className="hidden md:block fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t border-border">
        <div className="flex items-center justify-around h-16 px-2 max-w-lg mx-auto">
          {/* Left two items */}
          {navItems.slice(0, 2).map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ${
                active ? "text-primary" : "text-muted-foreground hover:text-foreground"}`
                }>
                
                <Icon className={`w-5 h-5 ${active ? "stroke-[2.5]" : ""}`} />
                <span className="text-[10px] font-medium">{label}</span>
              </Link>);

          })}

          {/* Centre Sell Button */}
          <Link to="/sell" className="flex flex-col items-center gap-1 -mt-5">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-transform active:scale-95 ${
            location.pathname === "/sell" ? "bg-primary/90" : "bg-primary"}`
            }>
              <PlusCircle className="w-7 h-7 text-white stroke-[2]" />
            </div>
            <span className="text-[10px] font-medium text-primary">Sell</span>
          </Link>

          {/* Right two items */}
          {navItems.slice(2).map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ${
                active ? "text-primary" : "text-muted-foreground hover:text-foreground"}`
                }>
                
                <Icon className={`w-5 h-5 ${active ? "stroke-[2.5]" : ""}`} />
                <span className="text-[10px] font-medium">{label}</span>
              </Link>);

          })}
        </div>
      </nav>

      {/* Mobile bottom tab bar */}
      <MobileTabBar />

      <CookieConsent />
    </div>);

}