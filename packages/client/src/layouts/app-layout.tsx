import {
  Bookmark,
  Home,
  MessageCircle,
  Route,
  Search,
  Settings,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import AppLogo from '@/components/app-logo';
import { m } from '@/paraglide/messages';
import { useProfileStatusQuery } from '@/queries/profile-query';

export default function AppLayout() {
  const { data } = useProfileStatusQuery();
  const profile = data?.data;
  const { pathname } = useLocation();
  const tabs = [
    { label: m.nav_home(), to: '/app/dashboard', icon: Home },
    { label: m.nav_explore(), to: '/app/explore', icon: Search },
    {
      label: m.nav_saved_pathways(),
      to: '/app/saved-pathways',
      icon: Bookmark,
    },
    {
      label: m.nav_roadmap(),
      to: '/app/roadmap',
      icon: Route,
      hidden: !profile?.aiEnabled && !profile?.hasRoadmap,
    },
    {
      label: m.nav_advisor(),
      to: '/app/advisor',
      icon: MessageCircle,
      hidden: !profile?.aiEnabled && !profile?.hasConversations,
    },
  ];
  return (
    <div className="appShell">
      <header className="appBar">
        <Link to="/app/dashboard" aria-label={'Aica · ' + m.nav_home()}>
          <AppLogo />
        </Link>
        <nav>
          {tabs
            .filter((tab) => !tab.hidden)
            .map(({ label, to, icon: Icon }) => (
              <NavLink key={to} to={to}>
                <Icon size={19} aria-hidden />
                {label}
              </NavLink>
            ))}
        </nav>
        <NavLink to="/app/settings">
          <Settings size={19} aria-hidden />
          {m.nav_settings()}
        </NavLink>
      </header>
      <div key={pathname} className="min-h-0 flex-1 overflow-auto">
        <Outlet />
      </div>
    </div>
  );
}
