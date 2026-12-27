import { PageHeader, Panel, Segmented } from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { PricingSettingsTab } from "./PricingSettingsTab";

export function SettingsView() {
  const { dict, language, setLanguage } = useLanguage();
  const t = useText();

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader title={dict.admin.tabs.settings} />
      <PricingSettingsTab />
      <Panel title={t("Language", "භාෂාව")}>
        <div className="max-w-xs">
          <Segmented
            label={t("Language", "භාෂාව")}
            value={language}
            onChange={setLanguage}
            options={[
              { id: "en", label: "English" },
              { id: "si", label: "සිංහල" },
            ]}
          />
        </div>
      </Panel>
    </div>
  );
}

export default SettingsView;
