import { useState } from "react";
import { Button } from "./Button";
import { texts } from "./i18n/en";
import { useNewVersion } from "./new-version";

/** «There is a new version», with its button (V3-146): the page is never reloaded under your hands. */
export function NewVersionNote() {
  const ready = useNewVersion();
  const [later, setLater] = useState(false);
  if (!ready || later) return null;
  const t = texts.app.newVersion;
  return (
    <div className="new-version" role="status">
      <span>{t.ready}</span>
      <Button variant="primary" onClick={() => location.reload()}>
        {t.load}
      </Button>
      <Button onClick={() => setLater(true)}>{t.later}</Button>
    </div>
  );
}
