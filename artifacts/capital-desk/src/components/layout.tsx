import { Link, useLocation } from "wouter";
import { 
  Building2, 
  LayoutDashboard, 
  Briefcase, 
  FileSpreadsheet, 
  PiggyBank,
  History,
  Scale,
  Home,
  Sparkles
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";

const navItems = [
  { title: "Home", url: "/", icon: Home },
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Positions", url: "/positions", icon: Briefcase },
  { title: "Net Capital", url: "/net-capital", icon: FileSpreadsheet },
  { title: "Customer Reserve", url: "/customer-reserve", icon: PiggyBank },
  { title: "Saved Reports", url: "/reports", icon: History },
  { title: "Haircut Schedule", url: "/haircuts", icon: Scale },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar variant="inset" className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <SidebarHeader className="border-b border-sidebar-border/50 py-4 px-4">
        <Link href="/" className="flex items-center gap-2 text-sidebar-foreground hover:text-sidebar-primary-foreground transition-colors cursor-pointer">
          <div className="flex aspect-square size-8 items-center justify-center rounded-sm bg-sidebar-primary text-sidebar-primary-foreground">
            <Building2 className="size-5" />
          </div>
          <div className="flex flex-col gap-0.5 leading-none">
            <span className="font-bold text-sm tracking-wide">Capital Desk</span>
            <span className="text-[10px] text-sidebar-foreground/70 uppercase tracking-widest font-mono">Broker-Dealer SEC</span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase tracking-wider text-sidebar-foreground/50 mt-4 mb-2">Computation & Tracking</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url} tooltip={item.title}>
                    <Link href={item.url} className="flex items-center gap-3">
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        
        <SidebarGroup className="mt-auto pb-4">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  isActive={location === "/ai"} 
                  tooltip="AI Assistant"
                  className={location === "/ai" ? "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary" : "hover:bg-primary/5 hover:text-primary"}
                >
                  <Link href="/ai" className="flex items-center gap-3 font-medium">
                    <Sparkles className={`size-4 ${location === "/ai" ? "text-primary" : "text-muted-foreground group-hover:text-primary"}`} />
                    <span>AI Assistant</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <div className="flex flex-1 flex-col min-h-screen bg-background">
        <main className="flex-1 w-full p-6 sm:p-8 max-w-6xl mx-auto overflow-x-hidden">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
