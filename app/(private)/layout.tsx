import PortalShell from "@/components/private/PortalShell";
import { ChatWidget } from "@/components/chatbot/ChatWidget";

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell>
      {children}
      <ChatWidget />
    </PortalShell>
  );
}
