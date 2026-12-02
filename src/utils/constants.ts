interface NavItem {
  label: string;
  to: string;
}

export const APP_NAME = 'BookStore';

export const NAV_LINKS: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Catalogue', to: '/catalogue' },
];