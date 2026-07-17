import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LayoutDashboard, Briefcase, FileSpreadsheet, PiggyBank, History, Scale } from "lucide-react";

export default function Home() {
  const links = [
    {
      title: "Dashboard",
      description: "Real-time monitor for your compliance status and key metrics.",
      icon: LayoutDashboard,
      href: "/dashboard",
      color: "text-blue-500",
      bg: "bg-blue-500/10",
    },
    {
      title: "Positions",
      description: "Manage your proprietary inventory and active securities.",
      icon: Briefcase,
      href: "/positions",
      color: "text-indigo-500",
      bg: "bg-indigo-500/10",
    },
    {
      title: "Net Capital",
      description: "Perform SEC Rule 15c3-1 net capital computations.",
      icon: FileSpreadsheet,
      href: "/net-capital",
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
    },
    {
      title: "Customer Reserve",
      description: "Calculate SEC Rule 15c3-3 customer reserve requirements.",
      icon: PiggyBank,
      href: "/customer-reserve",
      color: "text-amber-500",
      bg: "bg-amber-500/10",
    },
    {
      title: "Saved Reports",
      description: "Access historical computation snapshots and compliance artifacts.",
      icon: History,
      href: "/reports",
      color: "text-purple-500",
      bg: "bg-purple-500/10",
    },
    {
      title: "Haircut Schedule",
      description: "View statutory regulatory deductions by security type.",
      icon: Scale,
      href: "/haircuts",
      color: "text-slate-500",
      bg: "bg-slate-500/10",
    },
  ];

  return (
    <div className="flex flex-col gap-10">
      <header>
        <h1 className="text-4xl font-bold tracking-tight text-foreground">Welcome to Capital Desk</h1>
        <p className="text-lg text-muted-foreground mt-2">Your broker-dealer compliance command center</p>
      </header>

      <section className="bg-card border rounded-xl p-8 shadow-sm">
        <h2 className="text-2xl font-semibold mb-4">What is Capital Desk?</h2>
        <p className="text-muted-foreground leading-relaxed max-w-4xl text-lg">
          Capital Desk is a comprehensive regulatory accounting tool designed specifically for broker-dealers. 
          It streamlines the management of SEC Rule 15c3-1 net capital computations, applies statutory haircut 
          schedules to your firm's proprietary inventory, and monitors SEC Rule 15c3-3 customer reserve requirements. 
          By unifying these critical compliance functions into a single dashboard, Capital Desk ensures your firm 
          operates within required regulatory thresholds efficiently and accurately.
        </p>
      </section>

      <section>
        <h2 className="text-2xl font-semibold mb-6">Quick Access</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {links.map((link) => (
            <Link key={link.href} href={link.href}>
              <Card className="h-full hover:border-primary/50 hover:shadow-md transition-all cursor-pointer group">
                <CardHeader>
                  <div className={`size-12 rounded-lg flex items-center justify-center mb-4 ${link.bg}`}>
                    <link.icon className={`size-6 ${link.color}`} />
                  </div>
                  <CardTitle className="group-hover:text-primary transition-colors">{link.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm text-muted-foreground leading-relaxed">
                    {link.description}
                  </CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
