import { Switch, Route } from "wouter";
import { MotionConfig } from "framer-motion";
import { Toaster } from "./components/ui/toaster";
import { TooltipProvider } from "./components/ui/tooltip";
import { ThemeProvider } from "./components/ui/theme-provider";
import Layout from "./components/Layout";
import PortfolioInitialization from "./components/PortfolioInitialization";
import CaseStudy from "./pages/CaseStudy";
import Portfolio from "./pages/Portfolio";
import NotFound from "./pages/not-found";
import { portfolioPath } from "./lib/portfolioSections";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/projects/:slug" component={CaseStudy} />
        <Route path={portfolioPath} component={Portfolio} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <PortfolioInitialization>
            <Toaster />
            <Router />
          </PortfolioInitialization>
        </TooltipProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}

export default App;
