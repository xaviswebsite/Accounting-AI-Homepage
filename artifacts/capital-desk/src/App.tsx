import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { AppLayout } from '@/components/layout';

import Home from '@/pages/home';
import Dashboard from '@/pages/dashboard';
import Positions from '@/pages/positions';
import NetCapital from '@/pages/net-capital';
import CustomerReserve from '@/pages/customer-reserve';
import Reports from '@/pages/reports';
import Haircuts from '@/pages/haircuts';
import AiAssistant from '@/pages/ai-assistant';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/positions" component={Positions} />
        <Route path="/net-capital" component={NetCapital} />
        <Route path="/customer-reserve" component={CustomerReserve} />
        <Route path="/reports" component={Reports} />
        <Route path="/haircuts" component={Haircuts} />
        <Route path="/ai" component={AiAssistant} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
