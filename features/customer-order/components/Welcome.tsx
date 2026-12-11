"use client";
import { useState } from "react";
import { tr } from "../i18n";
import type { Language } from "../i18n";
import { languages, copy } from "../copy";
import Icon from "./Icon";


export default function Welcome({ tableName, language, onContinue }: { tableName: string; language: Language; onContinue: (language: Language) => Promise<void> }) {
  const [selectedLanguage, setSelectedLanguage] = useState(language);
  const [stage, setStage] = useState<"welcome" | "language">("welcome");
  const [saving, setSaving] = useState(false);
  const text = copy[selectedLanguage];
  return <div className="welcomeScreen">
    <div className="welcomeGlow" />
    <div className="welcomeOrnament"><span>ML</span></div>
    <p className="eyebrow">MAISON LUCAS · {tableName}</p>
    <h1>{stage === "welcome" ? text.welcome : tr(selectedLanguage, "chooseLanguage")}</h1>
    <p>{stage === "welcome" ? text.welcomeText : tr(selectedLanguage, "chooseLanguageText")}</p>
    {stage === "language" && <div className="welcomeLanguages">{languages.map(item => <button className={selectedLanguage === item.code ? "active" : ""} key={item.code} onClick={() => setSelectedLanguage(item.code)}>{item.label}</button>)}</div>}
    {stage === "welcome"
      ? <button className="primaryButton" onClick={() => setStage("language")}>{text.continue}<Icon name="chevron" /></button>
      : <button className="primaryButton" disabled={saving} onClick={async () => { setSaving(true); await onContinue(selectedLanguage); setSaving(false); }}>{saving ? "..." : text.continue}<Icon name="chevron" /></button>}
    <div className="welcomeSparkles" aria-hidden><i /><i /><i /><i /><i /></div>
  </div>;
}
