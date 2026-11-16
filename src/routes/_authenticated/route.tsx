import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ServiceTransition } from "@/components/ServiceTransition";
import { serviceFromRedirect } from "@/lib/services";
import { useRouterState } from "@tanstack/react-router";

function OpeningService() {
  const href = useRouterState({ select: s => s.location.href });
  return <ServiceTransition service={serviceFromRedirect(href)} />;
}

export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  pendingComponent: OpeningService,
  pendingMs: 0,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
