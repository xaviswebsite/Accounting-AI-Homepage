import { useGetDashboard, useComputeNetCapital } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { formatCurrency, formatNumber } from "@/lib/format";
import { AlertCircle, CheckCircle2, XCircle, TrendingUp, ShieldAlert, Activity, DollarSign, List, PiggyBank } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from "recharts";

export default function Dashboard() {
  const { data: dashboard, isLoading: dashboardLoading } = useGetDashboard();
  const { data: netCapitalData, isLoading: netCapitalLoading } = useComputeNetCapital();

  const isLoading = dashboardLoading || netCapitalLoading;

  if (isLoading) {
    return <div className="flex h-full min-h-[400px] items-center justify-center text-muted-foreground">Loading dashboard...</div>;
  }

  if (!dashboard) {
    return <div className="flex h-full min-h-[400px] items-center justify-center text-muted-foreground">No data available</div>;
  }

  const { complianceStatus } = dashboard;
  
  const statusConfig = {
    COMPLIANT: {
      icon: CheckCircle2,
      color: "text-status-compliant",
      bg: "bg-status-compliant/10 border-status-compliant/20",
      title: "Compliant",
      message: "Broker-dealer is operating within all required net capital and reserve thresholds."
    },
    WARNING: {
      icon: AlertCircle,
      color: "text-status-warning",
      bg: "bg-status-warning/10 border-status-warning/20",
      title: "Warning: Early Warning Threshold",
      message: "Net capital is approaching minimum requirements or AI ratio is elevated."
    },
    DEFICIENT: {
      icon: XCircle,
      color: "text-status-deficient",
      bg: "bg-status-deficient/10 border-status-deficient/20",
      title: "Deficient: Regulatory Violation",
      message: "Broker-dealer has fallen below minimum net capital requirements or reserve deficiency."
    }
  };

  const StatusIcon = statusConfig[complianceStatus].icon;
  const statusStyles = statusConfig[complianceStatus];

  // Haircuts for chart
  const haircutChartData = netCapitalData?.haircutsByType
    ?.filter(h => h.haircutAmount > 0)
    .sort((a, b) => b.haircutAmount - a.haircutAmount) || [];

  const CHART_COLORS = [
    "hsl(var(--chart-1))",
    "hsl(var(--chart-2))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-4))",
    "hsl(var(--chart-5))",
    "hsl(var(--muted-foreground))"
  ];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Command Center</h1>
          <p className="text-muted-foreground mt-1">Real-time 15c3-1 and 15c3-3 compliance monitor</p>
        </div>
        <div className="text-sm text-muted-foreground bg-muted px-3 py-1.5 rounded-md border">
          Last computed: <span className="font-mono text-foreground">{new Date(dashboard.lastUpdated).toLocaleString()}</span>
        </div>
      </header>

      <Alert className={`border ${statusStyles.bg}`}>
        <StatusIcon className={`h-5 w-5 ${statusStyles.color}`} />
        <AlertTitle className={`font-semibold ${statusStyles.color}`}>{statusStyles.title}</AlertTitle>
        <AlertDescription className="text-foreground mt-1 text-sm">
          {statusStyles.message}
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm flex flex-col min-h-[140px]">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Excess Net Capital</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="mt-auto">
            <div className={`text-xl font-bold font-mono leading-tight ${dashboard.excessNetCapital < 0 ? 'text-destructive' : 'text-foreground'}`}>
              {formatCurrency(dashboard.excessNetCapital)}
            </div>
            <p className="text-xs text-muted-foreground mt-2 truncate">
              Required: {formatCurrency(dashboard.minimumNetCapital)}
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-sm flex flex-col min-h-[140px]">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">AI Ratio</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="mt-auto">
            <div className={`text-xl font-bold font-mono leading-tight ${dashboard.aggregateIndebtednessRatio >= 15 ? 'text-destructive' : dashboard.aggregateIndebtednessRatio >= 10 ? 'text-status-warning' : 'text-foreground'}`}>
              {formatNumber(dashboard.aggregateIndebtednessRatio)}x
            </div>
            <p className="text-xs text-muted-foreground mt-2 truncate">
              Max threshold: 15.00x
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-sm flex flex-col min-h-[140px]">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Reserve Surplus</CardTitle>
            <PiggyBank className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="mt-auto">
            <div className={`text-xl font-bold font-mono leading-tight ${dashboard.reserveSurplusDeficiency < 0 ? 'text-destructive' : 'text-foreground'}`}>
              {formatCurrency(dashboard.reserveSurplusDeficiency)}
            </div>
            <p className="text-xs text-muted-foreground mt-2 truncate">
              Required: {formatCurrency(dashboard.customerReserveRequired)}
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-sm flex flex-col min-h-[140px]">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Total Haircuts</CardTitle>
            <ShieldAlert className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="mt-auto">
            <div className="text-xl font-bold font-mono leading-tight text-foreground">
              {formatCurrency(dashboard.totalHaircuts)}
            </div>
            <p className="text-xs text-muted-foreground mt-2 truncate">
              Market Value: {formatCurrency(dashboard.totalMarketValue)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="shadow-sm flex flex-col min-h-[400px]">
          <CardHeader>
            <CardTitle>Haircut Breakdown</CardTitle>
            <CardDescription>Composition of regulatory deductions by security type</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex pb-8">
            {haircutChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={haircutChartData}
                    dataKey="haircutAmount"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={120}
                    paddingAngle={2}
                  >
                    {haircutChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--background))' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm border rounded-lg bg-muted/20">
                No haircuts to display
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm min-h-[400px]">
          <CardHeader>
            <CardTitle>Portfolio Summary</CardTitle>
            <CardDescription>Security positions generating haircuts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-8 mt-4">
              <div className="flex items-center">
                <div className="h-12 w-12 flex items-center justify-center bg-primary/10 text-primary rounded-xl mr-5 shrink-0">
                  <List className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base font-semibold text-foreground truncate">Active Positions</p>
                  <p className="text-sm text-muted-foreground truncate">Total distinct securities</p>
                </div>
                <div className="font-mono text-xl font-medium shrink-0 ml-4">{dashboard.positionCount}</div>
              </div>
              <div className="flex items-center">
                <div className="h-12 w-12 flex items-center justify-center bg-primary/10 text-primary rounded-xl mr-5 shrink-0">
                  <DollarSign className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base font-semibold text-foreground truncate">Total Market Value</p>
                  <p className="text-sm text-muted-foreground truncate">Gross market exposure</p>
                </div>
                <div className="font-mono text-xl font-medium shrink-0 ml-4">{formatCurrency(dashboard.totalMarketValue)}</div>
              </div>
              <div className="flex items-center">
                <div className="h-12 w-12 flex items-center justify-center bg-primary/10 text-primary rounded-xl mr-5 shrink-0">
                  <Activity className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base font-semibold text-foreground truncate">Blended Haircut Rate</p>
                  <p className="text-sm text-muted-foreground truncate">Effective deduction</p>
                </div>
                <div className="font-mono text-xl font-medium shrink-0 ml-4">
                  {dashboard.totalMarketValue > 0 
                    ? ((dashboard.totalHaircuts / dashboard.totalMarketValue) * 100).toFixed(2) + '%'
                    : '0.00%'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
