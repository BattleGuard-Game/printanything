export const metadata = {
  title: 'Users - Dashboard',
  description: 'Manage users',
};

export default function UsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}