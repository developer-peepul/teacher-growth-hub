"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { API_URL, authHeaders } from "../../../lib/api";
import { useLanguage } from "../../../lib/preferences";
import AdminShell from "../../../components/AdminShell";
import AdminModules from "../../../components/AdminModules";
import AdminMedia from "../../../components/AdminMedia";
import { PageHeader } from "../../../components/AdminUi";

export default function AdminModulesPage() {
  const router = useRouter();
  const language = useLanguage();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let active = true;
    async function check() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return router.replace("/admin/login");
      try {
        const response = await fetch(`${API_URL}/admin/homework`, { headers: await authHeaders({ required: true }) });
        if (!response.ok) return router.replace("/admin/login");
        if (active) setAllowed(true);
      } catch {
        router.replace("/admin/login");
      }
    }
    check();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <AdminShell language={language} activePath="/admin/modules">
      <PageHeader
        title={language === "hi" ? "मॉड्यूल और अपलोड" : "Modules & uploads"}
        text={language === "hi" ? "नए मॉड्यूल प्रकाशित करें और गृहकार्य की फ़ाइलें जोड़ें।" : "Publish new modules and attach homework files."}
      />
      {allowed ? (
        <>
          <AdminModules language={language} />
          <AdminMedia language={language} />
        </>
      ) : (
        <p className="text-sm text-[#51607F]">{language === "hi" ? "लोड हो रहा है..." : "Loading..."}</p>
      )}
    </AdminShell>
  );
}
