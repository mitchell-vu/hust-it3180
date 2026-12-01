import { navItems } from "./sidebar";
import { SidebarNavigationSectionDividers } from "@/components/application/app-navigation/sidebar-navigation/sidebar-section-dividers";
import { MobileNavigationHeader } from "@/components/application/app-navigation/base-components/mobile-header";

const App = () => (
  <div className="flex flex-col bg-primary lg:flex-row">
    <MobileNavigationHeader />

    <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex">
      <SidebarNavigationSectionDividers items={navItems} />
    </div>

    <div
      style={{ paddingLeft: 280 }}
      className="invisible hidden lg:sticky lg:top-0 lg:bottom-0 lg:left-0 lg:block"
    />

    <main className="min-w-0 min-h-screen flex-1 bg-primary pt-8 pb-12">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-5 px-4 lg:px-8">
          <p className="text-primary">hello</p>
        </div>
      </div>
    </main>
  </div>
);

export default App;
