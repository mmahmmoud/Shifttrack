import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import Sidebar from "./Sidebar";

type Props = {
  children: React.ReactNode;
  allowedRoles?: string[];
  title?: string;
};

export default async function AppShell({ children, allowedRoles, title }: Props) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (allowedRoles && !allowedRoles.includes(session.role)) redirect("/login");

  return (
    <div className="app-shell">
      <Sidebar role={session.role as any} username={session.username} />
      <div className="main-content">
        {title && (
          <div className="topbar">
            <span className="topbar-title">{title}</span>
          </div>
        )}
        <div className="page">{children}</div>
      </div>
    </div>
  );
}
