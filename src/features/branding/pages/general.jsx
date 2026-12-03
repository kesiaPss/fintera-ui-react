import AppNameForm from "../components/AppNameForm";
import GeneralSettingsForm from "../../settings/components/GeneralSettingsForm";
import LegalSettingsForm from "../../settings/components/LegalSettingsForm";
import RegionalSettingsForm from "../../settings/components/RegionalSettingsForm";

function General() {
  return (
    <div id="general" className="tab-pane active w-full">
      <div>
        <AppNameForm />
        <GeneralSettingsForm />
        <LegalSettingsForm />
        <RegionalSettingsForm />
      </div>
    </div>
  );
}

export default General;
